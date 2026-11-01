<?php
/**
 * Scheduled scan-evidence retention cleanup.
 *
 * @package CoderEmbassy\AWAC
 */

namespace CoderEmbassy\AWAC\Privacy;

use CoderEmbassy\AWAC\Database\Schema;
use CoderEmbassy\AWAC\Settings\Settings;
use RuntimeException;
use Throwable;

defined( 'ABSPATH' ) || exit;

/**
 * Removes scan evidence after the configured local retention period.
 */
final class EvidenceRetention {
	/**
	 * Daily cleanup hook.
	 */
	const CRON_HOOK = 'ceaw_cleanup_expired_evidence';

	/**
	 * Atomic cleanup lock option.
	 */
	const LOCK_OPTION = 'ceaw_retention_cleanup_lock';

	/**
	 * Maximum age of a cleanup lock, in seconds.
	 */
	const LOCK_TTL = 1800;

	/**
	 * Number of runs removed in each transaction.
	 */
	const BATCH_SIZE = 100;

	/**
	 * Register scheduling and execution hooks.
	 *
	 * @return void
	 */
	public static function register() {
		add_action( self::CRON_HOOK, array( self::class, 'run' ) );
		add_action( 'init', array( self::class, 'ensure_scheduled' ) );
	}

	/**
	 * Schedule cleanup when the plugin is activated.
	 *
	 * @return void
	 */
	public static function activate() {
		self::ensure_scheduled();
	}

	/**
	 * Remove the recurring event when the plugin is deactivated.
	 *
	 * Stored evidence is intentionally left untouched on deactivation.
	 *
	 * @return void
	 */
	public static function deactivate() {
		wp_clear_scheduled_hook( self::CRON_HOOK );
		delete_option( self::LOCK_OPTION );
	}

	/**
	 * Ensure active sites receive the cron event after an in-place update.
	 *
	 * @return void
	 */
	public static function ensure_scheduled() {
		if ( false !== wp_next_scheduled( self::CRON_HOOK ) ) {
			return;
		}

		wp_schedule_event( time() + HOUR_IN_SECONDS, 'daily', self::CRON_HOOK );
	}

	/**
	 * Run the configured retention cleanup.
	 *
	 * @return int Number of expired scan runs removed.
	 */
	public static function run() {
		if ( ! self::acquire_lock() ) {
			return 0;
		}

		try {
			$settings = Settings::get();
			$cutoff   = gmdate( 'Y-m-d H:i:s', time() - ( DAY_IN_SECONDS * $settings['retention_days'] ) );

			return self::purge_before( $cutoff );
		} catch ( Throwable $throwable ) {
			unset( $throwable );

			if ( function_exists( 'wc_get_logger' ) ) {
				wc_get_logger()->error(
					'AWAC could not finish its scheduled evidence-retention cleanup.',
					array( 'source' => 'awac' )
				);
			}

			return 0;
		} finally {
			delete_option( self::LOCK_OPTION );
		}
	}

	/**
	 * Purge all scan runs older than a UTC cutoff.
	 *
	 * This method is public so installations can invoke and verify the same
	 * cleanup path manually without duplicating deletion logic.
	 *
	 * @param string $cutoff UTC MySQL datetime cutoff.
	 * @return int Number of expired scan runs removed.
	 */
	public static function purge_before( $cutoff ) {
		$cutoff = (string) $cutoff;

		if ( ! self::is_mysql_datetime( $cutoff ) ) {
			return 0;
		}

		$deleted = 0;

		do {
			$batch_count = self::purge_batch( $cutoff );
			$deleted    += $batch_count;
		} while ( self::BATCH_SIZE === $batch_count );

		return $deleted;
	}

	/**
	 * Remove one transactional batch and reconcile affected canonical issues.
	 *
	 * @param string $cutoff UTC MySQL datetime cutoff.
	 * @return int Number of runs removed in this batch.
	 * @throws RuntimeException When a database operation fails.
	 * @throws Throwable When the transaction must be rolled back.
	 */
	private static function purge_batch( $cutoff ) {
		global $wpdb;

		$tables = Schema::table_names( $wpdb->prefix );
		$runs   = $tables[0];
		$pages  = $tables[1];
		$issues = $tables[2];
		$events = $tables[3];
		$notes  = $tables[4];

		if ( false === $wpdb->query( 'START TRANSACTION' ) ) { // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- Begin the plugin-owned retention transaction.
			throw new RuntimeException( 'Unable to start the AWAC evidence-retention transaction.' );
		}

		try {
			$run_ids = $wpdb->get_col( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- Retention operates on plugin-owned evidence tables.
				$wpdb->prepare(
					'SELECT id FROM %i WHERE started_at < %s ORDER BY id ASC LIMIT %d FOR UPDATE',
					$runs,
					$cutoff,
					self::BATCH_SIZE
				)
			);

			if ( ! empty( $wpdb->last_error ) ) {
				throw new RuntimeException( 'Unable to select expired AWAC runs.' );
			}

			$run_ids = array_values( array_filter( array_map( 'absint', $run_ids ) ) );

			if ( empty( $run_ids ) ) {
				if ( false === $wpdb->query( 'COMMIT' ) ) { // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- Commit the empty plugin-owned retention transaction.
					throw new RuntimeException( 'Unable to commit the AWAC evidence-retention transaction.' );
				}
				return 0;
			}

			$placeholders = implode( ', ', array_fill( 0, count( $run_ids ), '%d' ) );
			$issue_ids    = $wpdb->get_col( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- Affected canonical issues must be reconciled after occurrence deletion.
				$wpdb->prepare(
					"SELECT DISTINCT issue_id FROM %i WHERE run_id IN ({$placeholders})", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- Placeholder count is generated from integer IDs only.
					array_merge( array( $events ), $run_ids )
				)
			);

			if ( ! empty( $wpdb->last_error ) ) {
				throw new RuntimeException( 'Unable to select affected AWAC issues.' );
			}

			self::delete_for_ids( $events, 'run_id', $run_ids );
			self::delete_for_ids( $pages, 'run_id', $run_ids );
			self::delete_for_ids( $runs, 'id', $run_ids );

			foreach ( array_values( array_filter( array_map( 'absint', $issue_ids ) ) ) as $issue_id ) {
				self::reconcile_issue( $issue_id, $issues, $events, $pages, $notes );
			}

			if ( false === $wpdb->query( 'COMMIT' ) ) { // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- Commit the plugin-owned retention transaction.
				throw new RuntimeException( 'Unable to commit the AWAC evidence-retention transaction.' );
			}

			return count( $run_ids );
		} catch ( Throwable $throwable ) {
			$wpdb->query( 'ROLLBACK' ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- Roll back the plugin-owned retention transaction.
			throw $throwable;
		}
	}

	/**
	 * Rebuild a canonical issue from retained occurrences or remove the orphan.
	 *
	 * @param int    $issue_id Issue ID.
	 * @param string $issues   Issues table.
	 * @param string $events   Occurrences table.
	 * @param string $pages    Pages table.
	 * @param string $notes    Dismissals table.
	 * @return void
	 * @throws RuntimeException When a database operation fails.
	 */
	private static function reconcile_issue( $issue_id, $issues, $events, $pages, $notes ) {
		global $wpdb;

		$latest = $wpdb->get_row( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- Canonical evidence is rebuilt from retained plugin-owned records.
			$wpdb->prepare(
				'SELECT o.run_id, o.page_id, o.observed_at, o.impact, o.targets, o.selector, o.html_excerpt, o.failure_summary, o.help_url, p.page_key, p.page_type, p.scenario FROM %i o INNER JOIN %i p ON p.id = o.page_id WHERE o.issue_id = %d ORDER BY o.observed_at DESC, o.id DESC LIMIT 1',
				$events,
				$pages,
				$issue_id
			),
			ARRAY_A
		);

		if ( ! empty( $wpdb->last_error ) ) {
			throw new RuntimeException( 'Unable to read retained AWAC issue evidence.' );
		}

		if ( empty( $latest ) ) {
			self::delete_for_ids( $notes, 'issue_id', array( $issue_id ) );
			// Fix records are remediation history, not scan evidence. They include
			// the before-state required by separately packaged add-ons to reverse
			// an applied change, so retention cleanup must never remove them.
			self::delete_for_ids( $issues, 'id', array( $issue_id ) );
			return;
		}

		$earliest = $wpdb->get_row( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- Canonical first-seen data is rebuilt from retained plugin-owned records.
			$wpdb->prepare(
				'SELECT run_id, observed_at FROM %i WHERE issue_id = %d ORDER BY observed_at ASC, id ASC LIMIT 1',
				$events,
				$issue_id
			),
			ARRAY_A
		);

		if ( empty( $earliest ) || ! empty( $wpdb->last_error ) ) {
			throw new RuntimeException( 'Unable to read retained AWAC first-seen evidence.' );
		}

		$updated = $wpdb->update( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- Canonical issue state must reference retained evidence only.
			$issues,
			array(
				'page_key'          => $latest['page_key'],
				'page_type'         => $latest['page_type'],
				'scenario'          => $latest['scenario'],
				'impact'            => $latest['impact'],
				'targets'           => $latest['targets'],
				'selector'          => $latest['selector'],
				'html_excerpt'      => $latest['html_excerpt'],
				'failure_summary'   => $latest['failure_summary'],
				'help_url'          => $latest['help_url'],
				'first_seen_at'     => $earliest['observed_at'],
				'last_seen_at'      => $latest['observed_at'],
				'first_seen_run_id' => absint( $earliest['run_id'] ),
				'last_seen_run_id'  => absint( $latest['run_id'] ),
				'last_page_id'      => absint( $latest['page_id'] ),
			),
			array( 'id' => $issue_id ),
			array( '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%d', '%d', '%d' ),
			array( '%d' )
		);

		if ( false === $updated ) {
			throw new RuntimeException( 'Unable to reconcile retained AWAC issue evidence.' );
		}
	}

	/**
	 * Delete records whose integer reference is in an allowlisted ID set.
	 *
	 * @param string $table  Plugin table name.
	 * @param string $column Allowlisted reference column.
	 * @param int[]  $ids    Positive integer IDs.
	 * @return void
	 * @throws RuntimeException When deletion fails.
	 */
	private static function delete_for_ids( $table, $column, array $ids ) {
		global $wpdb;

		$allowed_columns = array( 'id', 'run_id', 'issue_id' );
		if ( ! in_array( $column, $allowed_columns, true ) || empty( $ids ) ) {
			return;
		}

		$placeholders = implode( ', ', array_fill( 0, count( $ids ), '%d' ) );

		if (
			false === $wpdb->query( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- Delete only plugin-owned records selected by integer IDs.
				$wpdb->prepare( // phpcs:ignore WordPress.DB.PreparedSQLPlaceholders.ReplacementsWrongNumber -- The dynamic ID placeholder count exactly matches the unpacked integer ID list.
					"DELETE FROM %i WHERE %i IN ({$placeholders})", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- Placeholder count comes from integer IDs.
					$table,
					$column,
					...$ids
				)
			)
		) {
			throw new RuntimeException( 'AWAC evidence-retention database operation failed.' );
		}
	}

	/**
	 * Validate the internal UTC cutoff format.
	 *
	 * @param string $value Candidate datetime.
	 * @return bool
	 */
	private static function is_mysql_datetime( $value ) {
		$date = \DateTimeImmutable::createFromFormat( '!Y-m-d H:i:s', $value, new \DateTimeZone( 'UTC' ) );

		return false !== $date && $date->format( 'Y-m-d H:i:s' ) === $value;
	}

	/**
	 * Acquire an atomic lock and replace stale locks.
	 *
	 * @return bool
	 */
	private static function acquire_lock() {
		$now = time();

		if ( add_option( self::LOCK_OPTION, $now, '', false ) ) {
			return true;
		}

		$locked_at = (int) get_option( self::LOCK_OPTION, 0 );
		if ( $locked_at > 0 && ( $now - $locked_at ) < self::LOCK_TTL ) {
			return false;
		}

		delete_option( self::LOCK_OPTION );

		return add_option( self::LOCK_OPTION, $now, '', false );
	}

	/**
	 * Static-only class.
	 */
	private function __construct() {}
}
