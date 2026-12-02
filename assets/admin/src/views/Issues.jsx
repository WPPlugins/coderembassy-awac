/**
 * Phase 5 canonical issue lifecycle workspace.
 */
import { useEffect, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { CheckCircle2, Filter, RotateCcw, ShieldAlert, TriangleAlert } from 'lucide-react';
import { dismissIssue, fetchIssues, friendlyError, reinstateIssue } from '../api';

const FILTERS = [
	{ key: 'lifecycle_status', label: __( 'Lifecycle', 'coderembassy-awac' ), options: [ [ '', __( 'All lifecycle states', 'coderembassy-awac' ) ], [ 'open', __( 'Open', 'coderembassy-awac' ) ], [ 'regressed', __( 'Regressed', 'coderembassy-awac' ) ], [ 'resolved', __( 'Resolved', 'coderembassy-awac' ) ] ] },
	{ key: 'rule_source', label: __( 'Rule source', 'coderembassy-awac' ), options: [ [ '', __( 'All rule sources', 'coderembassy-awac' ) ], [ 'axe', 'axe-core' ], [ 'ceaw', 'AWAC WooCommerce' ] ] },
	{ key: 'profile', label: __( 'Runner profile', 'coderembassy-awac' ), options: [ [ '', __( 'All profiles', 'coderembassy-awac' ) ], [ 'guest', __( 'Guest', 'coderembassy-awac' ) ], [ 'admin', __( 'Admin', 'coderembassy-awac' ) ] ] },
	{ key: 'impact', label: __( 'Impact', 'coderembassy-awac' ), options: [ [ '', __( 'All impacts', 'coderembassy-awac' ) ], [ 'critical', __( 'Critical', 'coderembassy-awac' ) ], [ 'serious', __( 'Serious', 'coderembassy-awac' ) ], [ 'moderate', __( 'Moderate', 'coderembassy-awac' ) ], [ 'minor', __( 'Minor', 'coderembassy-awac' ) ] ] },
];

const formatDate = ( value ) => {
	if ( ! value ) return __( 'Not recorded', 'coderembassy-awac' );
	const date = new Date( value );
	return Number.isNaN( date.getTime() ) ? value : date.toLocaleString();
};

const readableExcerpt = ( value ) => {
	if ( typeof value !== 'string' || ! /^\s*&(?:amp;)?lt;/i.test( value ) ) return value;
	const decoder = document.createElement( 'textarea' );
	decoder.innerHTML = value;
	let decoded = decoder.value;
	if ( /^\s*&lt;/i.test( decoded ) ) {
		decoder.innerHTML = decoded;
		decoded = decoder.value;
	}
	return decoded;
};

function IssueCard( { issue, onChanged } ) {
	const [ note, setNote ] = useState( '' );
	const [ dismissing, setDismissing ] = useState( false );
	const [ busy, setBusy ] = useState( false );
	const [ message, setMessage ] = useState( '' );
	const isDismissed = issue.disposition === 'dismissed';

	const dismiss = async () => {
		setBusy( true );
		setMessage( '' );
		try {
			await dismissIssue( issue.id, note );
			setDismissing( false );
			setNote( '' );
			setMessage( __( 'Dismissal recorded in the audit log.', 'coderembassy-awac' ) );
			onChanged();
		} catch ( error ) {
			setMessage( friendlyError( error ) );
		} finally {
			setBusy( false );
		}
	};

	const reinstate = async () => {
		setBusy( true );
		setMessage( '' );
		try {
			await reinstateIssue( issue.id );
			setMessage( __( 'Issue reinstated as actionable.', 'coderembassy-awac' ) );
			onChanged();
		} catch ( error ) {
			setMessage( friendlyError( error ) );
		} finally {
			setBusy( false );
		}
	};

	return (
		<article className="ceaw-card ceaw-issue-card" aria-labelledby={ `ceaw-issue-${ issue.id }` }>
			<div className="ceaw-issue-card__header">
				<div><p className="ceaw-kicker">{ issue.rule_source === 'ceaw' ? __( 'WooCommerce rule', 'coderembassy-awac' ) : __( 'Automated rule', 'coderembassy-awac' ) }</p><h3 id={ `ceaw-issue-${ issue.id }` }>{ issue.rule_id }</h3></div>
				<div className="ceaw-issue-badges"><span className={ `ceaw-status ceaw-status--${ issue.impact }` }>{ issue.impact }</span><span className="ceaw-status">{ issue.lifecycle_status }</span></div>
			</div>
			<p className="ceaw-issue-summary">{ issue.failure_summary || __( 'No failure summary was supplied.', 'coderembassy-awac' ) }</p>
			<div className="ceaw-issue-meta"><span>{ sprintf( __( 'Page: %s', 'coderembassy-awac' ), issue.page_type || __( 'Other', 'coderembassy-awac' ) ) }</span><span>{ sprintf( __( 'Profile: %s', 'coderembassy-awac' ), issue.profile || __( 'Unknown', 'coderembassy-awac' ) ) }</span><span>{ sprintf( __( 'Last seen: %s', 'coderembassy-awac' ), formatDate( issue.last_seen_at ) ) }</span></div>
			{ issue.page_url && <p className="ceaw-issue-url"><a href={ issue.page_url } target="_blank" rel="noreferrer">{ issue.page_url }</a></p> }
			<details className="ceaw-issue-evidence"><summary>{ __( 'View redacted evidence', 'coderembassy-awac' ) }</summary><p><strong>{ __( 'Selector', 'coderembassy-awac' ) }</strong> <code>{ issue.selector || __( 'Not supplied', 'coderembassy-awac' ) }</code></p><pre>{ readableExcerpt( issue.html_excerpt ) || __( 'No HTML excerpt was stored.', 'coderembassy-awac' ) }</pre><p>{ issue.wcag_tags?.join( ', ' ) }</p></details>
			<div className="ceaw-issue-card__actions">
				{ isDismissed ? <button type="button" className="ceaw-button" onClick={ reinstate } disabled={ busy }><RotateCcw size={ 16 } aria-hidden="true" />{ __( 'Reinstate', 'coderembassy-awac' ) }</button> : <button type="button" className="ceaw-button" onClick={ () => setDismissing( current => ! current ) } disabled={ busy }>{ __( 'Dismiss with note', 'coderembassy-awac' ) }</button> }
				{ message && <span className="ceaw-form__status" role="status">{ message }</span> }
			</div>
			{ dismissing && <div className="ceaw-dismiss-form"><label htmlFor={ `ceaw-dismiss-note-${ issue.id }` }>{ __( 'Why is this finding being dismissed?', 'coderembassy-awac' ) }</label><textarea id={ `ceaw-dismiss-note-${ issue.id }` } value={ note } onChange={ event => setNote( event.target.value ) } rows="3" maxLength="1000" /><button type="button" className="ceaw-button ceaw-button--primary" onClick={ dismiss } disabled={ busy || note.trim().length < 3 }>{ __( 'Save dismissal', 'coderembassy-awac' ) }</button></div> }
		</article>
	);
}

export default function Issues() {
	const [ filters, setFilters ] = useState( {} );
	const [ payload, setPayload ] = useState( { items: [], total: 0 } );
	const [ loading, setLoading ] = useState( true );
	const [ error, setError ] = useState( '' );
	const [ reload, setReload ] = useState( 0 );

	useEffect( () => {
		let active = true;
		setLoading( true );
		setError( '' );
		fetchIssues( filters )
			.then( next => { if ( active ) setPayload( next ); } )
			.catch( requestError => { if ( active ) setError( friendlyError( requestError ) ); } )
			.finally( () => { if ( active ) setLoading( false ); } );
		return () => { active = false; };
	}, [ filters, reload ] );

	return (
		<section aria-labelledby="ceaw-issues-heading">
			<div className="ceaw-section-heading"><div><p className="ceaw-kicker">{ __( 'Evidence lifecycle', 'coderembassy-awac' ) }</p><h2 id="ceaw-issues-heading">{ __( 'Issues', 'coderembassy-awac' ) }</h2></div><span>{ sprintf( __( '%d total', 'coderembassy-awac' ), payload.total || 0 ) }</span></div>
			<div className="ceaw-notice ceaw-notice--info"><ShieldAlert size={ 19 } aria-hidden="true" /><div><strong>{ __( 'Review findings in context', 'coderembassy-awac' ) }</strong><p>{ __( 'Statuses describe evidence observed by AWAC. They are not a conformance score or a substitute for human evaluation.', 'coderembassy-awac' ) }</p></div></div>
			<div className="ceaw-card ceaw-issue-filters" aria-label={ __( 'Issue filters', 'coderembassy-awac' ) }><Filter size={ 18 } aria-hidden="true" /><div className="ceaw-issue-filters__grid">{ FILTERS.map( filter => <div className="ceaw-field" key={ filter.key }><label htmlFor={ `ceaw-filter-${ filter.key }` }>{ filter.label }</label><select id={ `ceaw-filter-${ filter.key }` } value={ filters[ filter.key ] || '' } onChange={ event => setFilters( current => ( { ...current, [ filter.key ]: event.target.value } ) ) }>{ filter.options.map( option => <option value={ option[0] } key={ option[0] }>{ option[1] }</option> ) }</select></div> ) }</div></div>
			{ error && <div className="ceaw-error" role="alert"><TriangleAlert size={ 18 } aria-hidden="true" /><p>{ error }</p></div> }
			{ loading ? <p className="ceaw-panel-status" role="status">{ __( 'Loading issues...', 'coderembassy-awac' ) }</p> : payload.items?.length ? <div className="ceaw-issue-list">{ payload.items.map( issue => <IssueCard key={ issue.id } issue={ issue } onChanged={ () => setReload( value => value + 1 ) } /> ) }</div> : <div className="ceaw-card ceaw-empty"><CheckCircle2 size={ 30 } aria-hidden="true" /><h3>{ __( 'No issues match these filters', 'coderembassy-awac' ) }</h3><p>{ __( 'Run an initial page scan or broaden the filters to review more evidence.', 'coderembassy-awac' ) }</p></div> }
		</section>
	);
}
