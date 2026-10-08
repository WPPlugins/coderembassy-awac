/**
 * Honest Phase 2 dashboard in the shared CoderEmbassy admin language.
 */
import { __, sprintf } from '@wordpress/i18n';
import {
	Activity,
	AlertTriangle,
	ArrowRight,
	CheckCircle2,
	Info,
	ListChecks,
	ScanSearch,
	Settings,
} from 'lucide-react';

const formatDate = ( value ) => {
	if ( ! value ) return __( 'Not finished', 'coderembassy-awac' );
	const date = new Date( value );
	return Number.isNaN( date.getTime() ) ? value : date.toLocaleString();
};

function MetricCard( { icon: Icon, tone, value, label } ) {
	return (
		<div className={ `ceaw-metric ceaw-metric--${ tone }` }>
			<Icon size={ 19 } aria-hidden="true" />
			<div><strong>{ value }</strong><span>{ label }</span></div>
		</div>
	);
}

export default function Dashboard( { runs, runTotal, issueSummary, loading, extensionBadges = [] } ) {
	const openCritical = Number( issueSummary?.open_critical || 0 );
	const affectedPages = Number( issueSummary?.affected_pages || 0 );
	const regressions = Number( issueSummary?.new_regressions || 0 );
	const resolved = Number( issueSummary?.resolved_30_days || 0 );
	const trend = Array.isArray( issueSummary?.trend ) ? issueSummary.trend : [];
	const trendMax = Math.max( 1, ...trend.map( item => Number( item.findings || 0 ) ) );

	return (
		<section aria-labelledby="ceaw-dashboard-heading">
			<div className="ceaw-notice ceaw-notice--warning">
				<Info size={ 19 } aria-hidden="true" />
				<div><strong>{ __( 'Automated findings are only part of an accessibility review', 'coderembassy-awac' ) }</strong><p>{ __( 'AWAC reports evidence and trends from local automated checks. Knowledgeable human evaluation is still required; this dashboard never presents a compliance score.', 'coderembassy-awac' ) }</p></div>
			</div>

			<div className="ceaw-hero">
				<div className="ceaw-hero__body">
					<div className="ceaw-hero__meta">
						<span className="ceaw-hero__badge">{ __( 'WCAG 2.2 AA', 'coderembassy-awac' ) }</span>
						<span className="ceaw-hero__status"><CheckCircle2 size={ 15 } aria-hidden="true" />{ __( 'REST connected', 'coderembassy-awac' ) }</span>
						{ extensionBadges.length > 0 && (
							<div className="ceaw-hero__extensions" aria-label={ __( 'Active extensions', 'coderembassy-awac' ) }>
								{ extensionBadges.map( ( badge ) => (
									<span className="ceaw-hero__extension" key={ badge.id }>
										<CheckCircle2 size={ 14 } aria-hidden="true" />
										<strong>{ badge.label }</strong>
										{ badge.version && <span>{ badge.version }</span> }
									</span>
								) ) }
							</div>
						) }
					</div>
					<h2 id="ceaw-dashboard-heading">{ __( 'CoderEmbassy AWAC for WooCommerce', 'coderembassy-awac' ) }</h2>
					<p>{ __( 'Audit WooCommerce shopping journeys, review evidence, and prepare safe remediation without making false compliance claims.', 'coderembassy-awac' ) }</p>
					<a className="ceaw-button ceaw-hero__action" href="#/audit">{ __( 'Open Audit', 'coderembassy-awac' ) }<ArrowRight size={ 17 } aria-hidden="true" /></a>
				</div>
				<div className="ceaw-hero__summary" role="group" aria-label={ __( 'Audit readiness', 'coderembassy-awac' ) }>
					<p>{ __( 'Audit status', 'coderembassy-awac' ) }</p>
					<h3>{ __( 'Evidence tracked', 'coderembassy-awac' ) }</h3>
					<ul>
						<li><span>{ __( 'Open barriers', 'coderembassy-awac' ) }</span><strong>{ issueSummary?.open_issues || 0 }</strong></li>
						<li><span>{ __( 'Human review', 'coderembassy-awac' ) }</span><strong>{ issueSummary?.human_review || 0 }</strong></li>
						<li><span>{ __( 'Scan runs', 'coderembassy-awac' ) }</span><strong>{ runTotal }</strong></li>
					</ul>
				</div>
			</div>

			<div className="ceaw-metrics" role="group" aria-label={ __( 'AWAC status summary', 'coderembassy-awac' ) }>
				<MetricCard icon={ AlertTriangle } tone="amber" value={ openCritical } label={ __( 'Open critical barriers', 'coderembassy-awac' ) } />
				<MetricCard icon={ ListChecks } tone="purple" value={ affectedPages } label={ __( 'Affected pages', 'coderembassy-awac' ) } />
				<MetricCard icon={ Activity } tone="blue" value={ regressions } label={ __( 'New regressions', 'coderembassy-awac' ) } />
				<MetricCard icon={ CheckCircle2 } tone="green" value={ resolved } label={ __( 'Resolved (30 days)', 'coderembassy-awac' ) } />
			</div>

			<div className="ceaw-baseline">
				<div><p className="ceaw-kicker">{ __( 'Review honestly', 'coderembassy-awac' ) }</p><h2>{ openCritical ? __( 'Start with open critical barriers', 'coderembassy-awac' ) : __( 'Build your first evidence baseline', 'coderembassy-awac' ) }</h2><p>{ openCritical ? __( 'Open the Issues view to inspect evidence, confirm the affected page, and record a reason when a finding is dismissed.', 'coderembassy-awac' ) : __( 'Run the initial page set from Audit, then return here for lifecycle counts and seven-day finding trends.', 'coderembassy-awac' ) }</p></div>
				<a className="ceaw-button" href={ openCritical ? '#/issues' : '#/audit' }>{ openCritical ? __( 'Review Issues', 'coderembassy-awac' ) : __( 'Open Audit', 'coderembassy-awac' ) }<ArrowRight size={ 16 } aria-hidden="true" /></a>
			</div>

			<div className="ceaw-dashboard-grid">
				<div className="ceaw-dashboard-panel">
					<div className="ceaw-panel-heading"><div><Activity size={ 18 } aria-hidden="true" /><h2>{ __( 'Recent scan runs', 'coderembassy-awac' ) }</h2></div><span>{ runTotal }</span></div>
					{ loading ? (
						<p className="ceaw-panel-status" role="status">{ __( 'Loading scan runs...', 'coderembassy-awac' ) }</p>
					) : runs.length === 0 ? (
						<div className="ceaw-panel-empty"><ScanSearch size={ 30 } aria-hidden="true" /><strong>{ __( 'No scan runs yet', 'coderembassy-awac' ) }</strong><p>{ __( 'Connection probes do not create scan history. Open Audit and run an initial-state page scan to begin evidence.', 'coderembassy-awac' ) }</p></div>
					) : (
						<div className="ceaw-table-scroll" tabIndex="0" role="region" aria-label={ __( 'Recent scan runs table', 'coderembassy-awac' ) }>
							<table className="ceaw-table"><caption className="screen-reader-text">{ sprintf( __( '%d most recent scan runs', 'coderembassy-awac' ), runs.length ) }</caption><thead><tr><th scope="col">{ __( 'Run', 'coderembassy-awac' ) }</th><th scope="col">{ __( 'Started', 'coderembassy-awac' ) }</th><th scope="col">{ __( 'Profile', 'coderembassy-awac' ) }</th><th scope="col">{ __( 'Mode', 'coderembassy-awac' ) }</th><th scope="col">{ __( 'Status', 'coderembassy-awac' ) }</th></tr></thead><tbody>{ runs.map( ( run ) => <tr key={ run.id }><th scope="row">#{ run.id }</th><td>{ formatDate( run.started_at ) }</td><td>{ run.profile }</td><td>{ run.mode }</td><td><span className="ceaw-status">{ run.status }</span></td></tr> ) }</tbody></table>
						</div>
					) }
				</div>

				<div className="ceaw-dashboard-panel">
					<div className="ceaw-panel-heading"><div><Settings size={ 18 } aria-hidden="true" /><h2>{ __( 'Audit readiness', 'coderembassy-awac' ) }</h2></div></div>
					<ul className="ceaw-readiness-list">
						<li><CheckCircle2 size={ 18 } aria-hidden="true" /><div><strong>{ __( 'Admin interface', 'coderembassy-awac' ) }</strong><span>{ __( 'Keyboard and screen-reader shell verified', 'coderembassy-awac' ) }</span></div></li>
						<li><CheckCircle2 size={ 18 } aria-hidden="true" /><div><strong>{ __( 'Data foundation', 'coderembassy-awac' ) }</strong><span>{ __( 'Seven audit tables and REST contracts ready', 'coderembassy-awac' ) }</span></div></li>
						<li><CheckCircle2 size={ 18 } aria-hidden="true" /><div><strong>{ __( 'Runner security', 'coderembassy-awac' ) }</strong><span>{ __( 'One-time guest, iframe, and admin-bar channels ready', 'coderembassy-awac' ) }</span></div></li>
					</ul>
				</div>

				<div className="ceaw-dashboard-panel ceaw-trend-panel">
					<div className="ceaw-panel-heading"><div><Activity size={ 18 } aria-hidden="true" /><h2>{ __( 'Findings this week', 'coderembassy-awac' ) }</h2></div><span>{ trend.reduce( ( total, item ) => total + Number( item.findings || 0 ), 0 ) }</span></div>
					{ trend.length ? <div className="ceaw-trend" role="img" aria-label={ __( 'Seven-day finding activity, not a compliance score', 'coderembassy-awac' ) }>{ trend.map( item => <div className="ceaw-trend__day" key={ item.date }><span>{ item.findings }</span><div className="ceaw-trend__bar" style={ { height: `${ Math.max( 8, ( Number( item.findings || 0 ) / trendMax ) * 100 ) }%` } } /><small>{ item.date.slice( 5 ) }</small></div> ) }</div> : <p className="ceaw-panel-status">{ __( 'No finding activity has been recorded yet.', 'coderembassy-awac' ) }</p> }
				</div>
			</div>
		</section>
	);
}
