/**
 * Phase 4 initial scanning workspace.
 */
import { useEffect, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { CheckCircle2, Clipboard, ExternalLink, Info, Monitor, ShieldCheck, TriangleAlert } from 'lucide-react';
import { createRunnerInvitation, fetchInitialPages, friendlyError, redeemAdminPreview } from '../api';
import { createAdminPreviewMessage, isTrustedRunnerMessage } from '../../../runner/src/protocol';

const initialIframeState = { status: 'idle', invitation: null, session: null, message: '' };

export default function Audit( { boot, settings } ) {
	const [ targetUrl, setTargetUrl ] = useState( boot.siteUrl || '' );
	const [ viewport, setViewport ] = useState( settings?.default_viewport || 'desktop' );
	const [ guestBusy, setGuestBusy ] = useState( false );
	const [ guestInvitation, setGuestInvitation ] = useState( null );
	const [ guestMessage, setGuestMessage ] = useState( '' );
	const [ iframeBusy, setIframeBusy ] = useState( false );
	const [ iframeState, setIframeState ] = useState( initialIframeState );
	const [ initialPages, setInitialPages ] = useState( [] );
	const [ pagesMessage, setPagesMessage ] = useState( '' );
	const iframeRef = useRef( null );
	const timeoutRef = useRef( null );

	useEffect( () => {
		if ( settings?.default_viewport ) setViewport( settings.default_viewport );
	}, [ settings?.default_viewport ] );

	useEffect( () => {
		fetchInitialPages()
			.then( payload => setInitialPages( Array.isArray( payload?.items ) ? payload.items : [] ) )
			.catch( error => setPagesMessage( friendlyError( error ) ) );
	}, [] );

	useEffect( () => {
		const onMessage = ( event ) => {
			if ( ! iframeState.invitation || ! iframeRef.current ) return;
			if ( ! isTrustedRunnerMessage( event, { origin: boot.siteOrigin, source: iframeRef.current.contentWindow, invitationId: iframeState.invitation.invitation_id } ) ) return;

			window.clearTimeout( timeoutRef.current );
			if ( event.data.type === 'ready' ) {
				setIframeState( current => ( { ...current, status: 'ready', message: event.data.message || __( 'Admin preview connection verified.', 'coderembassy-awac' ) } ) );
			} else if ( event.data.type === 'failed' ) {
				setIframeState( current => ( { ...current, status: 'failed', message: event.data.message || __( 'The admin preview runner could not connect.', 'coderembassy-awac' ) } ) );
			}
		};

		window.addEventListener( 'message', onMessage );
		return () => window.removeEventListener( 'message', onMessage );
	}, [ boot.siteOrigin, iframeState.invitation ] );

	useEffect( () => () => window.clearTimeout( timeoutRef.current ), [] );

	const invitationPayload = ( mode ) => ( { target_url: targetUrl, mode, viewport } );

	const createGuestLink = async () => {
		setGuestBusy( true );
		setGuestMessage( '' );
		setGuestInvitation( null );
		try {
			setGuestInvitation( await createRunnerInvitation( invitationPayload( 'token' ) ) );
			setGuestMessage( __( 'One-time link created. It expires in 10 minutes.', 'coderembassy-awac' ) );
		} catch ( error ) {
			setGuestMessage( friendlyError( error ) );
		} finally {
			setGuestBusy( false );
		}
	};

	const copyGuestLink = async () => {
		if ( ! guestInvitation ) return;
		try {
			await window.navigator.clipboard.writeText( guestInvitation.launch_url );
			setGuestMessage( __( 'Runner link copied. Open it in a private or incognito window.', 'coderembassy-awac' ) );
		} catch ( error ) {
			void error;
			setGuestMessage( __( 'Copy the selected runner link and open it in a private or incognito window.', 'coderembassy-awac' ) );
		}
	};

	const startIframeProbe = async () => {
		setIframeBusy( true );
		setIframeState( { status: 'connecting', invitation: null, session: null, message: __( 'Waiting for the same-origin iframe runner…', 'coderembassy-awac' ) } );
		window.clearTimeout( timeoutRef.current );
		try {
			const invitation = await createRunnerInvitation( invitationPayload( 'iframe' ) );
			const token = new URL( invitation.launch_url ).searchParams.get( 'ceaw_runner' );
			const session = await redeemAdminPreview( token, invitation.target_url );
			const launch = new URL( invitation.launch_url );
			launch.searchParams.set( 'ceaw_admin_preview', '1' );
			launch.searchParams.set( 'ceaw_admin_preview_id', invitation.invitation_id );
			setIframeState( { status: 'connecting', invitation: { ...invitation, launch_url: launch.toString() }, session, message: __( 'Waiting for the same-origin iframe runner…', 'coderembassy-awac' ) } );
			timeoutRef.current = window.setTimeout( () => {
				setIframeState( current => ( { ...current, status: 'fallback', message: __( 'The iframe did not respond. Use “Scan this page” in the front-end admin bar for this URL.', 'coderembassy-awac' ) } ) );
			}, 8000 );
		} catch ( error ) {
			setIframeState( { status: 'failed', invitation: null, session: null, message: friendlyError( error ) } );
		} finally {
			setIframeBusy( false );
		}
	};

	const sendAdminPreviewSession = () => {
		if ( ! iframeState.invitation || ! iframeState.session || ! iframeRef.current?.contentWindow ) return;
		iframeRef.current.contentWindow.postMessage( createAdminPreviewMessage( iframeState.invitation.invitation_id, iframeState.session ), boot.siteOrigin );
	};

	return (
		<section aria-labelledby="ceaw-audit-heading">
			<div className="ceaw-section-heading"><div><p className="ceaw-kicker">{ __( 'Runner connections', 'coderembassy-awac' ) }</p><h2 id="ceaw-audit-heading">{ __( 'Prepare an accessibility audit', 'coderembassy-awac' ) }</h2></div></div>

			<div className="ceaw-notice ceaw-notice--info"><Info size={ 19 } aria-hidden="true" /><div><strong>{ __( 'AWAC stores an initial accessibility scan for each page you audit', 'coderembassy-awac' ) }</strong><p>{ __( 'AWAC runs bundled axe checks and WooCommerce-aware static rules locally, then stores redacted evidence with the runner profile and viewport.', 'coderembassy-awac' ) }</p></div></div>

			<div className="ceaw-card ceaw-initial-pages" aria-labelledby="ceaw-initial-pages-heading">
				<div className="ceaw-panel-heading"><div><ShieldCheck size={ 18 } aria-hidden="true" /><h2 id="ceaw-initial-pages-heading">{ __( 'Initial page set', 'coderembassy-awac' ) }</h2></div><span>{ initialPages.length }</span></div>
				<p className="ceaw-help">{ __( 'Choose a discovered shopping-flow page to create a runner link. Guest links should be opened in a private window so results reflect the shopper experience.', 'coderembassy-awac' ) }</p>
				{ pagesMessage && <p className="ceaw-form__status" role="status">{ pagesMessage }</p> }
				<ul className="ceaw-readiness-list">
					{ initialPages.map( page => <li key={ page.url }><div><strong>{ page.page_type.replace( '_', ' ' ) }</strong><span>{ page.url }</span></div><button type="button" className="ceaw-button" onClick={ () => setTargetUrl( page.url ) }>{ __( 'Use page', 'coderembassy-awac' ) }</button></li> ) }
				</ul>
			</div>

			<div className="ceaw-card ceaw-runner-target">
				<div className="ceaw-field"><label htmlFor="ceaw-runner-url">{ __( 'Page to inspect', 'coderembassy-awac' ) }</label><input id="ceaw-runner-url" type="url" required value={ targetUrl } onChange={ event => setTargetUrl( event.target.value ) } aria-describedby="ceaw-runner-url-help" /><p id="ceaw-runner-url-help" className="ceaw-help">{ __( 'The full URL must use the exact same scheme, host, and port as this WordPress site.', 'coderembassy-awac' ) }</p></div>
				<div className="ceaw-field"><label htmlFor="ceaw-runner-viewport">{ __( 'Viewport profile', 'coderembassy-awac' ) }</label><select id="ceaw-runner-viewport" value={ viewport } onChange={ event => setViewport( event.target.value ) }><option value="desktop">{ __( 'Desktop', 'coderembassy-awac' ) }</option><option value="mobile">{ __( 'Mobile', 'coderembassy-awac' ) }</option></select></div>
			</div>

			<div className="ceaw-runner-grid">
				<section className="ceaw-card ceaw-runner-card" aria-labelledby="ceaw-guest-runner-heading">
					<ShieldCheck size={ 25 } aria-hidden="true" />
					<p className="ceaw-kicker">{ __( 'Accuracy baseline', 'coderembassy-awac' ) }</p>
					<h3 id="ceaw-guest-runner-heading">{ __( 'Private guest runner', 'coderembassy-awac' ) }</h3>
					<p>{ __( 'Create a signed, single-use link and open it in a private or incognito window. This avoids the admin bar, signed-in pricing, and shopper session data.', 'coderembassy-awac' ) }</p>
					<button type="button" className="ceaw-button ceaw-button--primary" onClick={ createGuestLink } disabled={ guestBusy || ! targetUrl }>{ guestBusy ? __( 'Creating…', 'coderembassy-awac' ) : __( 'Create private runner link', 'coderembassy-awac' ) }</button>
					{ guestInvitation && <div className="ceaw-runner-link"><label htmlFor="ceaw-private-runner-link">{ __( 'One-time link', 'coderembassy-awac' ) }</label><div><input id="ceaw-private-runner-link" readOnly value={ guestInvitation.launch_url } onFocus={ event => event.target.select() } /><button type="button" className="ceaw-icon-button" onClick={ copyGuestLink } aria-label={ __( 'Copy private runner link', 'coderembassy-awac' ) }><Clipboard size={ 17 } aria-hidden="true" /></button></div><p>{ __( 'Expires in 10 minutes and is consumed on first successful redemption.', 'coderembassy-awac' ) }</p></div> }
					<p className="ceaw-form__status" role="status" aria-live="polite">{ guestMessage }</p>
				</section>

				<section className="ceaw-card ceaw-runner-card" aria-labelledby="ceaw-iframe-runner-heading">
					<Monitor size={ 25 } aria-hidden="true" />
					<p className="ceaw-kicker">{ __( 'Admin preview', 'coderembassy-awac' ) }</p>
					<h3 id="ceaw-iframe-runner-heading">{ __( 'Same-origin iframe runner', 'coderembassy-awac' ) }</h3>
					<p>{ __( 'Verify that the target can run inside the hidden Audit-screen queue. Admin-preview results will remain explicitly labeled.', 'coderembassy-awac' ) }</p>
					<button type="button" className="ceaw-button" onClick={ startIframeProbe } disabled={ iframeBusy || ! targetUrl }>{ iframeBusy ? __( 'Starting…', 'coderembassy-awac' ) : __( 'Test admin preview connection', 'coderembassy-awac' ) }</button>
					{ iframeState.invitation && <iframe key={ iframeState.invitation.invitation_id } ref={ iframeRef } className="ceaw-runner-frame" src={ iframeState.invitation.launch_url } onLoad={ sendAdminPreviewSession } title={ __( 'AWAC admin preview runner', 'coderembassy-awac' ) } /> }
					<div className={ `ceaw-runner-state is-${ iframeState.status }` } role="status" aria-live="polite">{ iframeState.status === 'ready' ? <CheckCircle2 size={ 17 } aria-hidden="true" /> : iframeState.status === 'fallback' || iframeState.status === 'failed' ? <TriangleAlert size={ 17 } aria-hidden="true" /> : <ExternalLink size={ 17 } aria-hidden="true" /> }<span>{ iframeState.message || __( 'No admin preview connection tested yet.', 'coderembassy-awac' ) }</span></div>
				</section>
			</div>

			<div className="ceaw-baseline ceaw-runner-fallback"><div><p className="ceaw-kicker">{ __( 'CSP and frame fallback', 'coderembassy-awac' ) }</p><h2>{ __( 'Scan the live page from the admin bar', 'coderembassy-awac' ) }</h2><p>{ __( 'When a site blocks iframes, open the target while signed in and choose “Scan this page” in the WordPress admin bar. It uses the same rules and reports an admin profile.', 'coderembassy-awac' ) }</p></div></div>
		</section>
	);
}
