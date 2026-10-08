/**
 * Free-tier product help and workflow guidance.
 */
import { __ } from '@wordpress/i18n';
import { ArrowRight, BookOpen, CircleHelp, MessageSquare, ShieldCheck } from 'lucide-react';

function HelpCard( { icon: Icon, title, children, link, linkLabel } ) {
	return (
		<article className="ceaw-card ceaw-help-card">
			<div className="ceaw-help-card__icon" aria-hidden="true"><Icon size={ 21 } /></div>
			<h3>{ title }</h3>
			<div className="ceaw-help-card__body">{ children }</div>
			{ link && <a className="ceaw-button ceaw-help-card__link" href={ link }>{ linkLabel }<ArrowRight size={ 16 } aria-hidden="true" /></a> }
		</article>
	);
}

export default function Help() {
	return (
		<section aria-labelledby="ceaw-help-heading">
			<div className="ceaw-section-heading">
				<div><p className="ceaw-kicker">{ __( 'Getting started', 'coderembassy-awac' ) }</p><h2 id="ceaw-help-heading">{ __( 'Help', 'coderembassy-awac' ) }</h2></div>
			</div>

			<div className="ceaw-notice ceaw-notice--info" role="note">
				<CircleHelp size={ 19 } aria-hidden="true" />
				<div><strong>{ __( 'AWAC helps you review evidence', 'coderembassy-awac' ) }</strong><p>{ __( 'Automated checks cover only part of accessibility. Use the audit evidence together with knowledgeable human evaluation; AWAC never presents a compliance score.', 'coderembassy-awac' ) }</p></div>
			</div>

			<div className="ceaw-help-grid">
				<HelpCard icon={ BookOpen } title={ __( 'Run your first audit', 'coderembassy-awac' ) } link="#/audit" linkLabel={ __( 'Open Audit', 'coderembassy-awac' ) }>
					<ol>
						<li>{ __( 'Open Audit and choose a discovered shopping-flow page.', 'coderembassy-awac' ) }</li>
						<li>{ __( 'Use a private runner link for the most accurate guest view, or test the same-origin admin preview.', 'coderembassy-awac' ) }</li>
						<li>{ __( 'Return to Issues after the scan stores its evidence.', 'coderembassy-awac' ) }</li>
					</ol>
				</HelpCard>

				<HelpCard icon={ CircleHelp } title={ __( 'Understand Issues', 'coderembassy-awac' ) } link="#/issues" linkLabel={ __( 'Review Issues', 'coderembassy-awac' ) }>
					<p>{ __( 'Each finding describes an observed page, runner profile, impact, selector, and redacted evidence. Lifecycle labels show whether it is open, resolved, or returned in a later scan.', 'coderembassy-awac' ) }</p>
					<p>{ __( 'Dismissals require a note and remain in the audit history so the reason can be reviewed later.', 'coderembassy-awac' ) }</p>
				</HelpCard>

				<HelpCard icon={ BookOpen } title={ __( 'Add human review', 'coderembassy-awac' ) } link="#/manual-checks" linkLabel={ __( 'Open Manual Checks', 'coderembassy-awac' ) }>
					<p>{ __( 'Automated scans cannot confirm every keyboard, focus, screen-reader, or checkout journey. Record what you tested, the result, and an optional evidence reference in Manual Checks.', 'coderembassy-awac' ) }</p>
					<p>{ __( 'Use Statement to explain ongoing work and known limitations honestly.', 'coderembassy-awac' ) }</p>
				</HelpCard>

				<HelpCard icon={ ShieldCheck } title={ __( 'Privacy and safety', 'coderembassy-awac' ) }>
					<p>{ __( 'Runner links are same-origin and short-lived. Stored excerpts and selectors are redacted before evidence is saved.', 'coderembassy-awac' ) }</p>
					<p>{ __( 'AWAC does not place orders, contact payment gateways, or send page data to an external analytics service during these workflows.', 'coderembassy-awac' ) }</p>
				</HelpCard>
			</div>

			<div className="ceaw-card ceaw-help-contact">
				<div className="ceaw-help-card__icon" aria-hidden="true"><MessageSquare size={ 21 } /></div>
				<div><h3>{ __( 'Need more help?', 'coderembassy-awac' ) }</h3><p>{ __( 'Include the page type, runner profile, issue fingerprint, and a redacted screenshot or test reference when asking your site administrator or support channel for help. Do not include payment or customer information.', 'coderembassy-awac' ) }</p></div>
			</div>
		</section>
	);
}
