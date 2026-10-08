/**
 * Phase 6 guided manual WooCommerce accessibility checklist.
 */
import { useEffect, useMemo, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { CheckCircle2, ClipboardCheck, Info, Save, TriangleAlert } from 'lucide-react';
import { fetchManualChecks, friendlyError, saveManualCheck } from '../api';

const STATUS_OPTIONS = [
	[ 'not_tested', __( 'Not tested', 'coderembassy-awac' ) ],
	[ 'pass', __( 'Pass', 'coderembassy-awac' ) ],
	[ 'fail', __( 'Fail', 'coderembassy-awac' ) ],
	[ 'na', __( 'Not applicable', 'coderembassy-awac' ) ],
];

const formatDate = ( value ) => {
	if ( ! value ) return __( 'Not tested yet', 'coderembassy-awac' );
	const date = new Date( value.replace( ' ', 'T' ) + ( value.endsWith( 'Z' ) ? '' : 'Z' ) );
	return Number.isNaN( date.getTime() ) ? value : date.toLocaleString();
};

const groupItems = ( items ) => items.reduce( ( groups, item ) => {
		const category = item.category || __( 'Checklist', 'coderembassy-awac' );
		groups[ category ] = groups[ category ] || [];
		groups[ category ].push( item );
		return groups;
	}, {} );

export default function ManualChecks() {
	const [ payload, setPayload ] = useState( { items: [], summary: {} } );
	const [ drafts, setDrafts ] = useState( {} );
	const [ loading, setLoading ] = useState( true );
	const [ error, setError ] = useState( '' );
	const [ busy, setBusy ] = useState( '' );
	const [ message, setMessage ] = useState( '' );

	const load = async () => {
		setLoading( true );
		setError( '' );
		try {
			const next = await fetchManualChecks();
			setPayload( next );
			setDrafts( Object.fromEntries( ( next.items || [] ).map( item => [ item.check_key, { status: item.status, notes: item.notes || '', evidence_ref: item.evidence_ref || '' } ] ) ) );
		} catch ( requestError ) {
			setError( friendlyError( requestError ) );
		} finally {
			setLoading( false );
		}
	};

	useEffect( () => { load(); }, [] );

	const groups = useMemo( () => groupItems( payload.items || [] ), [ payload.items ] );
	const updateDraft = ( key, patch ) => setDrafts( current => ( { ...current, [ key ]: { ...( current[ key ] || {} ), ...patch } } ) );

	const save = async ( item ) => {
		const draft = drafts[ item.check_key ] || {};
		setBusy( item.check_key );
		setMessage( '' );
		try {
			await saveManualCheck( { check_key: item.check_key, status: draft.status || 'not_tested', notes: draft.notes || '', evidence_ref: draft.evidence_ref || '' } );
			setMessage( __( 'Manual-check result saved in the audit history.', 'coderembassy-awac' ) );
			await load();
		} catch ( requestError ) {
			setError( friendlyError( requestError ) );
		} finally {
			setBusy( '' );
		}
	};

	return (
		<section aria-labelledby="ceaw-manual-checks-heading">
			<div className="ceaw-section-heading"><div><p className="ceaw-kicker">{ __( 'Human review', 'coderembassy-awac' ) }</p><h2 id="ceaw-manual-checks-heading">{ __( 'Manual Checks', 'coderembassy-awac' ) }</h2></div><span>{ sprintf( __( '%d checks', 'coderembassy-awac' ), payload.total || 0 ) }</span></div>
			<div className="ceaw-notice ceaw-notice--info"><Info size={ 19 } aria-hidden="true" /><div><strong>{ __( 'Use this checklist alongside the automated scan', 'coderembassy-awac' ) }</strong><p>{ __( 'Record what you observed in the real WooCommerce journey. These results are evidence of your review, not a compliance score or legal conclusion.', 'coderembassy-awac' ) }</p></div></div>
			<div className="ceaw-check-summary" aria-label={ __( 'Manual-check summary', 'coderembassy-awac' ) }>
				{ [ [ 'pass', __( 'Pass', 'coderembassy-awac' ) ], [ 'fail', __( 'Fail', 'coderembassy-awac' ) ], [ 'na', __( 'Not applicable', 'coderembassy-awac' ) ], [ 'not_tested', __( 'Not tested', 'coderembassy-awac' ) ] ].map( item => <div className={ `ceaw-card ceaw-check-summary__item ceaw-check-summary__item--${ item[0] }` } key={ item[0] }><span>{ item[1] }</span><strong>{ payload.summary?.[ item[0] ] || 0 }</strong></div> ) }
			</div>
			{ error && <div className="ceaw-error" role="alert"><TriangleAlert size={ 18 } aria-hidden="true" /><p>{ error }</p><button type="button" className="ceaw-button" onClick={ load }>{ __( 'Try again', 'coderembassy-awac' ) }</button></div> }
			{ message && <p className="ceaw-form__status" role="status" aria-live="polite">{ message }</p> }
			{ loading ? <p className="ceaw-panel-status" role="status">{ __( 'Loading manual checks...', 'coderembassy-awac' ) }</p> : Object.entries( groups ).map( ( [ category, items ] ) => <section className="ceaw-check-group" aria-labelledby={ `ceaw-check-group-${ category.replace( /[^a-z0-9]+/gi, '-' ).toLowerCase() }` } key={ category }><div className="ceaw-check-group__heading"><ClipboardCheck size={ 19 } aria-hidden="true" /><h3 id={ `ceaw-check-group-${ category.replace( /[^a-z0-9]+/gi, '-' ).toLowerCase() }` }>{ category }</h3></div><div className="ceaw-check-list">{ items.map( item => { const draft = drafts[ item.check_key ] || {}; return <article className="ceaw-card ceaw-check-card" key={ item.check_key }><div className="ceaw-check-card__heading"><div><p className="ceaw-kicker">{ __( 'Guided check', 'coderembassy-awac' ) }</p><h4>{ item.label }</h4></div><span className={ `ceaw-status ceaw-status--${ draft.status || 'not_tested' }` }>{ STATUS_OPTIONS.find( option => option[0] === ( draft.status || 'not_tested' ) )?.[1] }</span></div><p>{ item.description }</p><div className="ceaw-check-card__fields"><div className="ceaw-field"><label htmlFor={ `ceaw-check-status-${ item.check_key }` }>{ __( 'Result', 'coderembassy-awac' ) }</label><select id={ `ceaw-check-status-${ item.check_key }` } value={ draft.status || 'not_tested' } onChange={ event => updateDraft( item.check_key, { status: event.target.value } ) }>{ STATUS_OPTIONS.map( option => <option value={ option[0] } key={ option[0] }>{ option[1] }</option> ) }</select></div><div className="ceaw-field"><label htmlFor={ `ceaw-check-notes-${ item.check_key }` }>{ __( 'Notes', 'coderembassy-awac' ) }</label><textarea id={ `ceaw-check-notes-${ item.check_key }` } rows="3" maxLength="4000" value={ draft.notes || '' } onChange={ event => updateDraft( item.check_key, { notes: event.target.value } ) } placeholder={ __( 'Describe what you observed and where.', 'coderembassy-awac' ) } /></div><div className="ceaw-field"><label htmlFor={ `ceaw-check-evidence-${ item.check_key }` }>{ __( 'Evidence reference (optional)', 'coderembassy-awac' ) }</label><input id={ `ceaw-check-evidence-${ item.check_key }` } type="text" maxLength="2000" value={ draft.evidence_ref || '' } onChange={ event => updateDraft( item.check_key, { evidence_ref: event.target.value } ) } placeholder={ __( 'Test case, screenshot, or ticket reference', 'coderembassy-awac' ) } /></div></div><div className="ceaw-check-card__footer"><span className="ceaw-help">{ formatDate( item.checked_at ) }{ item.tester_name ? ` · ${ item.tester_name }` : '' }</span><button type="button" className="ceaw-button ceaw-button--primary" onClick={ () => save( item ) } disabled={ busy === item.check_key }><Save size={ 16 } aria-hidden="true" />{ busy === item.check_key ? __( 'Saving...', 'coderembassy-awac' ) : __( 'Save result', 'coderembassy-awac' ) }</button></div></article>; } ) }</div></section> ) }
		</section>
	);
}
