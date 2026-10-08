/**
 * Accessible evidence-first progress report.
 */
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { AlertCircle, BarChart3, CheckCircle2, FileText, History, ShieldCheck } from 'lucide-react';
import { fetchReport, friendlyError } from '../api';

const EMPTY_REPORT = {
	meta: {},
	scope: {},
	summary: {},
	findings: [],
	change_history: [],
	manual_checks: { items: [], summary: {}, total: 0 },
	dismissals: [],
	human_review: [],
	exclusions: [],
	statement: {},
	limitations: [],
};

function formatDate( value ) {
	if ( ! value ) return __( 'Not recorded', 'coderembassy-awac' );
	try {
		return new Intl.DateTimeFormat( undefined, { dateStyle: 'medium', timeStyle: 'short' } ).format( new Date( value ) );
	} catch ( error ) {
		void error;
		return String( value );
	}
}

function Metric( { label, value, tone = '' } ) {
	return <article className={ `ceaw-report-metric ${ tone ? `is-${ tone }` : '' }` }><span>{ label }</span><strong>{ value ?? 0 }</strong></article>;
}

function EmptyTable( { children } ) {
	return <p className="ceaw-report-empty" role="status">{ children }</p>;
}

export default function Reports() {
	const [ report, setReport ] = useState( EMPTY_REPORT );
	const [ loading, setLoading ] = useState( true );
	const [ error, setError ] = useState( '' );

	useEffect( () => {
		let active = true;
		fetchReport()
			.then( payload => { if ( active ) setReport( { ...EMPTY_REPORT, ...payload } ); } )
			.catch( requestError => { if ( active ) setError( friendlyError( requestError ) ); } )
			.finally( () => { if ( active ) setLoading( false ); } );
		return () => { active = false; };
	}, [] );

	const summary = report.summary || {};
	const checks = report.manual_checks || EMPTY_REPORT.manual_checks;
	const findings = Array.isArray( report.findings ) ? report.findings : [];
	const history = Array.isArray( report.change_history ) ? report.change_history : [];
	const limitations = Array.isArray( report.limitations ) ? report.limitations : [];

	return (
		<section className="ceaw-report" aria-labelledby="ceaw-report-heading">
			<div className="ceaw-section-heading"><div><p className="ceaw-kicker">{ __( 'Evidence and progress', 'coderembassy-awac' ) }</p><h2 id="ceaw-report-heading">{ __( 'Accessibility progress report', 'coderembassy-awac' ) }</h2><p className="ceaw-help">{ __( 'A printable, evidence-based summary of the scans and human checks recorded in AWAC.', 'coderembassy-awac' ) }</p></div><span className="ceaw-report-generated">{ report.meta?.generated_at ? formatDate( report.meta.generated_at ) : '' }</span></div>

			{ error && <div className="ceaw-error" role="alert"><AlertCircle size={ 18 } aria-hidden="true" /><span>{ error }</span></div> }
			{ loading && <p className="ceaw-report-loading" role="status">{ __( 'Loading report evidence…', 'coderembassy-awac' ) }</p> }

			<div className="ceaw-notice ceaw-notice--info ceaw-report-notice"><ShieldCheck size={ 19 } aria-hidden="true" /><div><strong>{ __( 'Reports describe evidence, not compliance', 'coderembassy-awac' ) }</strong><p>{ __( 'Review the scope, runner profile, viewport, and limitations before sharing this progress summary.', 'coderembassy-awac' ) }</p></div></div>

			<div className="ceaw-report-metrics" aria-label={ __( 'Report summary', 'coderembassy-awac' ) }>
				<Metric label={ __( 'Open findings', 'coderembassy-awac' ) } value={ summary.open_issues } />
				<Metric label={ __( 'Critical findings', 'coderembassy-awac' ) } value={ summary.open_critical } tone="danger" />
				<Metric label={ __( 'Regressions', 'coderembassy-awac' ) } value={ summary.new_regressions } tone="warning" />
				<Metric label={ __( 'Affected pages', 'coderembassy-awac' ) } value={ summary.affected_pages } tone="info" />
			</div>

			<section className="ceaw-card ceaw-report-section" aria-labelledby="ceaw-report-findings-heading"><div className="ceaw-panel-heading"><div><BarChart3 size={ 18 } aria-hidden="true" /><h3 id="ceaw-report-findings-heading">{ __( 'Current findings', 'coderembassy-awac' ) }</h3></div><span>{ report.scope?.findings_total ?? findings.length }</span></div><p className="ceaw-help">{ report.scope?.findings_truncated ? __( 'This report includes the first 100 findings. Open Issues for the complete list.', 'coderembassy-awac' ) : __( 'Findings are grouped by their stable fingerprint and retain lifecycle, severity, and WCAG references.', 'coderembassy-awac' ) }</p>{ findings.length ? <div className="ceaw-report-table-wrap"><table className="ceaw-report-table"><caption className="screen-reader-text">{ __( 'Current accessibility findings', 'coderembassy-awac' ) }</caption><thead><tr><th scope="col">{ __( 'Rule', 'coderembassy-awac' ) }</th><th scope="col">{ __( 'Page', 'coderembassy-awac' ) }</th><th scope="col">{ __( 'Impact', 'coderembassy-awac' ) }</th><th scope="col">{ __( 'Lifecycle', 'coderembassy-awac' ) }</th><th scope="col">{ __( 'Last seen', 'coderembassy-awac' ) }</th></tr></thead><tbody>{ findings.map( finding => <tr key={ finding.fingerprint || `${ finding.rule_id }-${ finding.page_url }` }><th scope="row"><span className="ceaw-report-rule">{ finding.rule_id }</span><small>{ finding.rule_source }</small></th><td><span>{ finding.page_type || __( 'Page', 'coderembassy-awac' ) }</span><small>{ finding.page_url }</small></td><td><span className={ `ceaw-report-pill is-${ finding.impact }` }>{ finding.impact || __( 'Unknown', 'coderembassy-awac' ) }</span></td><td>{ finding.lifecycle_status || __( 'Open', 'coderembassy-awac' ) }</td><td>{ formatDate( finding.last_seen_at ) }</td></tr> ) }</tbody></table></div> : <EmptyTable>{ __( 'No scan findings have been recorded yet.', 'coderembassy-awac' ) }</EmptyTable>}</section>

			<div className="ceaw-report-columns">
				<section className="ceaw-card ceaw-report-section" aria-labelledby="ceaw-report-manual-heading"><div className="ceaw-panel-heading"><div><CheckCircle2 size={ 18 } aria-hidden="true" /><h3 id="ceaw-report-manual-heading">{ __( 'Human review', 'coderembassy-awac' ) }</h3></div><span>{ checks.summary?.pass ?? 0 } / { checks.total ?? 0 }</span></div><p className="ceaw-help">{ __( 'Manual checks are evidence recorded by a tester; untested checks remain visible as untested.', 'coderembassy-awac' ) }</p>{ checks.items?.length ? <ul className="ceaw-report-checklist">{ checks.items.map( check => <li key={ check.key }><span>{ check.label }</span><span className={ `ceaw-report-pill is-${ check.status }` }>{ check.status.replace( '_', ' ' ) }</span></li> ) }</ul> : <EmptyTable>{ __( 'No human-review results have been recorded yet.', 'coderembassy-awac' ) }</EmptyTable>}</section>

				<section className="ceaw-card ceaw-report-section" aria-labelledby="ceaw-report-history-heading"><div className="ceaw-panel-heading"><div><History size={ 18 } aria-hidden="true" /><h3 id="ceaw-report-history-heading">{ __( 'Change history', 'coderembassy-awac' ) }</h3></div><span>{ report.scope?.runs_total ?? history.length }</span></div><p className="ceaw-help">{ __( 'Recent runs show when evidence was collected, which profile ran, and how the run was triggered.', 'coderembassy-awac' ) }</p>{ history.length ? <div className="ceaw-report-table-wrap"><table className="ceaw-report-table"><caption className="screen-reader-text">{ __( 'Recent scan history', 'coderembassy-awac' ) }</caption><thead><tr><th scope="col">{ __( 'Started', 'coderembassy-awac' ) }</th><th scope="col">{ __( 'Profile', 'coderembassy-awac' ) }</th><th scope="col">{ __( 'Trigger', 'coderembassy-awac' ) }</th><th scope="col">{ __( 'Status', 'coderembassy-awac' ) }</th></tr></thead><tbody>{ history.slice( 0, 8 ).map( run => <tr key={ run.id }><th scope="row">{ formatDate( run.started_at ) }</th><td>{ run.profile } / { run.mode }</td><td>{ run.trigger_type }</td><td>{ run.status }</td></tr> ) }</tbody></table></div> : <EmptyTable>{ __( 'No scan runs have been recorded yet.', 'coderembassy-awac' ) }</EmptyTable>}</section>
			</div>

			<section className="ceaw-card ceaw-report-section" aria-labelledby="ceaw-report-notes-heading"><div className="ceaw-panel-heading"><div><FileText size={ 18 } aria-hidden="true" /><h3 id="ceaw-report-notes-heading">{ __( 'Scope and limitations', 'coderembassy-awac' ) }</h3></div></div><ul className="ceaw-report-limitations">{ limitations.map( limitation => <li key={ limitation }>{ limitation }</li> ) }</ul><p className="ceaw-help">{ __( 'This report is suitable for progress tracking and review conversations. It is not a legal conclusion or a claim that the site conforms to a standard.', 'coderembassy-awac' ) }</p></section>
		</section>
	);
}
