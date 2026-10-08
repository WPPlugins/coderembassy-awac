/**
 * Functional Phase 2 settings form.
 */
import { useEffect, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Save } from 'lucide-react';

export default function SettingsView( { settings, safeProducts, busy, onSave } ) {
	const [ retentionDays, setRetentionDays ] = useState( 365 );
	const [ viewport, setViewport ] = useState( 'desktop' );
	const [ safeProductId, setSafeProductId ] = useState( 0 );
	const [ announcement, setAnnouncement ] = useState( '' );

	useEffect( () => {
		if ( settings ) {
			setRetentionDays( settings.retention_days );
			setViewport( settings.default_viewport );
			setSafeProductId( settings.safe_product_id || 0 );
		}
	}, [ settings ] );

	const submit = async ( event ) => {
		event.preventDefault();
		setAnnouncement( '' );
		const saved = await onSave( { retention_days: Number( retentionDays ), default_viewport: viewport, safe_product_id: Number( safeProductId ) } );
		setAnnouncement( saved ? __( 'Settings saved.', 'coderembassy-awac' ) : __( 'Settings were not saved.', 'coderembassy-awac' ) );
	};

	return (
		<section aria-labelledby="ceaw-settings-heading">
			<div className="ceaw-section-heading"><div><p className="ceaw-kicker">{ __( 'Configuration', 'coderembassy-awac' ) }</p><h2 id="ceaw-settings-heading">{ __( 'Audit defaults', 'coderembassy-awac' ) }</h2></div></div>
			<form className="ceaw-card ceaw-form" onSubmit={ submit }>
				<div className="ceaw-field">
					<label htmlFor="ceaw-retention-days">{ __( 'Keep scan data for', 'coderembassy-awac' ) }</label>
					<div className="ceaw-input-suffix"><input id="ceaw-retention-days" type="number" min="30" max="3650" required value={ retentionDays } onChange={ ( event ) => setRetentionDays( event.target.value ) } aria-describedby="ceaw-retention-help" /><span>{ __( 'days', 'coderembassy-awac' ) }</span></div>
					<p id="ceaw-retention-help" className="ceaw-help">{ __( 'Choose between 30 days and 10 years. The default is 365 days. AWAC checks daily and deletes expired local scan evidence through WordPress cron.', 'coderembassy-awac' ) }</p>
				</div>
				<div className="ceaw-field">
					<label htmlFor="ceaw-default-viewport">{ __( 'Default audit viewport', 'coderembassy-awac' ) }</label>
					<select id="ceaw-default-viewport" value={ viewport } onChange={ ( event ) => setViewport( event.target.value ) } aria-describedby="ceaw-viewport-help"><option value="desktop">{ __( 'Desktop', 'coderembassy-awac' ) }</option><option value="mobile">{ __( 'Mobile', 'coderembassy-awac' ) }</option></select>
					<p id="ceaw-viewport-help" className="ceaw-help">{ __( 'Runner connections use this viewport unless an audit specifies another one.', 'coderembassy-awac' ) }</p>
				</div>
				<div className="ceaw-field">
					<label htmlFor="ceaw-safe-product">{ __( 'Safe test product', 'coderembassy-awac' ) }</label>
					<select id="ceaw-safe-product" value={ safeProductId } onChange={ ( event ) => setSafeProductId( event.target.value ) } aria-describedby="ceaw-safe-product-help"><option value="0">{ __( 'No safe product selected', 'coderembassy-awac' ) }</option>{ safeProducts.map( product => <option key={ product.id } value={ product.id }>{ product.name }</option> ) }</select>
					<p id="ceaw-safe-product-help" className="ceaw-help">{ __( 'Only published, in-stock simple products without backorders or purchase restrictions are offered. Synthetic carts use an isolated session and are cleared afterward.', 'coderembassy-awac' ) }</p>
				</div>
				<div className="ceaw-form__actions"><button type="submit" className="ceaw-button ceaw-button--primary" disabled={ busy }><Save size={ 16 } aria-hidden="true" />{ busy ? __( 'Saving...', 'coderembassy-awac' ) : __( 'Save settings', 'coderembassy-awac' ) }</button><p className="ceaw-form__status" role="status" aria-live="polite">{ announcement }</p></div>
			</form>
		</section>
	);
}
