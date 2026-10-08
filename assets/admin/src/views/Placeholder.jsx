/**
 * Honest placeholders for later build phases.
 */
import { __ } from '@wordpress/i18n';
import { getNavItem } from '../navigation';

const DESCRIPTIONS = {
	issues: () => __( 'Review canonical findings, lifecycle changes, and audit-grade dismissal notes.', 'coderembassy-awac' ),
	'manual-checks': () => __( 'Review the guided WooCommerce checklist.', 'coderembassy-awac' ),
	statement: () => __( 'Create and publish an editable accessibility statement.', 'coderembassy-awac' ),
	reports: () => __( 'Accessible evidence reports require scan and manual-check data.', 'coderembassy-awac' ),
	help: () => __( 'Product help will grow as each audited workflow becomes available.', 'coderembassy-awac' ),
};

export default function Placeholder( { route } ) {
	const item = getNavItem( route );
	const description = DESCRIPTIONS[ route ]?.() || __( 'This section is not available yet.', 'coderembassy-awac' );

	return (
		<section className="ceaw-card ceaw-placeholder" aria-labelledby="ceaw-placeholder-heading">
			<p className="ceaw-kicker">{ __( 'Coming later', 'coderembassy-awac' ) }</p>
			<h2 id="ceaw-placeholder-heading">{ item.label() }</h2>
			<p>{ description }</p>
		</section>
	);
}
