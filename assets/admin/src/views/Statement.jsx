/**
 * Phase 6 editable accessibility statement generator.
 */
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { CheckCircle2, FileText, Globe2, Save, Send, TriangleAlert } from 'lucide-react';
import { fetchStatement, friendlyError, publishStatement, saveStatement } from '../api';

const EMPTY = {
	fields: {
		organization_name: '',
		website_url: '',
		contact_email: '',
		last_reviewed: '',
		known_limitations: '',
		feedback_instructions: '',
	},
	content: '',
	status: 'draft',
	page_id: 0,
	page_url: '',
	updated_at: '',
	};

export default function Statement() {
	const [ statement, setStatement ] = useState( EMPTY );
	const [ loading, setLoading ] = useState( true );
	const [ busy, setBusy ] = useState( '' );
	const [ error, setError ] = useState( '' );
	const [ message, setMessage ] = useState( '' );

	const load = async () => {
		setLoading( true );
		setError( '' );
		try {
			setStatement( await fetchStatement() );
		} catch ( requestError ) {
			setError( friendlyError( requestError ) );
		} finally {
			setLoading( false );
		}
	};

	useEffect( () => { load(); }, [] );

	const updateField = ( key, value ) => setStatement( current => ( { ...current, fields: { ...current.fields, [ key ]: value } } ) );
	const saveDraft = async ( regenerate = false ) => {
		setBusy( regenerate ? 'generate' : 'save' );
		setError( '' );
		setMessage( '' );
		try {
			const next = await saveStatement( { ...statement.fields, content: statement.content, regenerate } );
			setStatement( next );
			setMessage( regenerate ? __( 'Statement regenerated from the questionnaire. Review and edit it before publishing.', 'coderembassy-awac' ) : __( 'Statement draft saved.', 'coderembassy-awac' ) );
		} catch ( requestError ) {
			setError( friendlyError( requestError ) );
		} finally {
			setBusy( '' );
		}
	};

	const publish = async () => {
		setBusy( 'publish' );
		setError( '' );
		setMessage( '' );
		try {
			const next = await publishStatement( { ...statement.fields, content: statement.content } );
			setStatement( next );
			setMessage( __( 'Statement published as a WordPress page.', 'coderembassy-awac' ) );
		} catch ( requestError ) {
			setError( friendlyError( requestError ) );
		} finally {
			setBusy( '' );
		}
	};

	return (
		<section aria-labelledby="ceaw-statement-heading">
			<div className="ceaw-section-heading"><div><p className="ceaw-kicker">{ __( 'Public information', 'coderembassy-awac' ) }</p><h2 id="ceaw-statement-heading">{ __( 'Accessibility Statement', 'coderembassy-awac' ) }</h2></div><span className="ceaw-status">{ statement.status === 'published' ? __( 'Published', 'coderembassy-awac' ) : __( 'Draft', 'coderembassy-awac' ) }</span></div>
			<div className="ceaw-notice ceaw-notice--info"><FileText size={ 19 } aria-hidden="true" /><div><strong>{ __( 'Generate an honest, editable starting point', 'coderembassy-awac' ) }</strong><p>{ __( 'AWAC describes ongoing accessibility work and known limitations. It never claims that a site is fully compliant or conformant.', 'coderembassy-awac' ) }</p></div></div>
			{ error && <div className="ceaw-error" role="alert"><TriangleAlert size={ 18 } aria-hidden="true" /><p>{ error }</p><button type="button" className="ceaw-button" onClick={ load }>{ __( 'Try again', 'coderembassy-awac' ) }</button></div> }
			{ loading ? <p className="ceaw-panel-status" role="status">{ __( 'Loading statement...', 'coderembassy-awac' ) }</p> : <>
				<div className="ceaw-statement-grid">
					<form className="ceaw-card ceaw-form" onSubmit={ event => { event.preventDefault(); saveDraft( false ); } }>
						<div className="ceaw-panel-heading"><div><Globe2 size={ 18 } aria-hidden="true" /><h3>{ __( 'Questionnaire', 'coderembassy-awac' ) }</h3></div></div>
						<div className="ceaw-field"><label htmlFor="ceaw-statement-organization">{ __( 'Organization name', 'coderembassy-awac' ) }</label><input id="ceaw-statement-organization" required maxLength="191" value={ statement.fields.organization_name || '' } onChange={ event => updateField( 'organization_name', event.target.value ) } /></div>
						<div className="ceaw-field"><label htmlFor="ceaw-statement-website">{ __( 'Website URL', 'coderembassy-awac' ) }</label><input id="ceaw-statement-website" type="url" required value={ statement.fields.website_url || '' } onChange={ event => updateField( 'website_url', event.target.value ) } /></div>
						<div className="ceaw-field"><label htmlFor="ceaw-statement-email">{ __( 'Accessibility contact email', 'coderembassy-awac' ) }</label><input id="ceaw-statement-email" type="email" required value={ statement.fields.contact_email || '' } onChange={ event => updateField( 'contact_email', event.target.value ) } /></div>
						<div className="ceaw-field"><label htmlFor="ceaw-statement-reviewed">{ __( 'Last reviewed', 'coderembassy-awac' ) }</label><input id="ceaw-statement-reviewed" type="date" required value={ statement.fields.last_reviewed || '' } onChange={ event => updateField( 'last_reviewed', event.target.value ) } /></div>
						<div className="ceaw-field"><label htmlFor="ceaw-statement-limitations">{ __( 'Known limitations', 'coderembassy-awac' ) }</label><textarea id="ceaw-statement-limitations" rows="5" maxLength="2000" value={ statement.fields.known_limitations || '' } onChange={ event => updateField( 'known_limitations', event.target.value ) } /></div>
						<div className="ceaw-field"><label htmlFor="ceaw-statement-feedback">{ __( 'Feedback instructions', 'coderembassy-awac' ) }</label><textarea id="ceaw-statement-feedback" rows="5" maxLength="2000" value={ statement.fields.feedback_instructions || '' } onChange={ event => updateField( 'feedback_instructions', event.target.value ) } /></div>
						<div className="ceaw-form__actions"><button type="button" className="ceaw-button" onClick={ () => saveDraft( true ) } disabled={ busy !== '' }>{ busy === 'generate' ? __( 'Generating...', 'coderembassy-awac' ) : __( 'Regenerate draft', 'coderembassy-awac' ) }</button><button type="submit" className="ceaw-button ceaw-button--primary" disabled={ busy !== '' }><Save size={ 16 } aria-hidden="true" />{ busy === 'save' ? __( 'Saving...', 'coderembassy-awac' ) : __( 'Save draft', 'coderembassy-awac' ) }</button></div>
					</form>
					<div className="ceaw-card ceaw-statement-editor"><div className="ceaw-panel-heading"><div><FileText size={ 18 } aria-hidden="true" /><h3>{ __( 'Editable statement', 'coderembassy-awac' ) }</h3></div></div><p className="ceaw-help">{ __( 'The content is stored as sanitized HTML so it can be published as an accessible WordPress page. Review every sentence before publishing.', 'coderembassy-awac' ) }</p><label htmlFor="ceaw-statement-content">{ __( 'Statement content', 'coderembassy-awac' ) }</label><textarea id="ceaw-statement-content" className="ceaw-statement-editor__textarea" rows="24" value={ statement.content || '' } onChange={ event => setStatement( current => ( { ...current, content: event.target.value, status: 'draft' } ) ) } /><div className="ceaw-form__actions"><button type="button" className="ceaw-button ceaw-button--primary" onClick={ publish } disabled={ busy !== '' || ! statement.content.trim() }><Send size={ 16 } aria-hidden="true" />{ busy === 'publish' ? __( 'Publishing...', 'coderembassy-awac' ) : __( 'Publish as page', 'coderembassy-awac' ) }</button>{ statement.page_url && <a className="ceaw-button" href={ statement.page_url } target="_blank" rel="noreferrer"><CheckCircle2 size={ 16 } aria-hidden="true" />{ __( 'View published page', 'coderembassy-awac' ) }</a> }</div></div>
				</div>
				{ message && <p className="ceaw-form__status" role="status" aria-live="polite">{ message }</p> }
			</> }
		</section>
	);
}
