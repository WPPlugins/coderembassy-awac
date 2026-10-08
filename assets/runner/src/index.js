import { __ } from '@wordpress/i18n';
import { isTrustedAdminPreviewSession, createRunnerMessage } from './protocol';
import { runCustomRules } from './customRules';
import './style.css';

const boot = window.ceawRunnerBoot || {};

const stripTransportParameters = () => {
	try {
		const url = new URL( window.location.href );
		url.searchParams.delete( 'ceaw_runner' );
		url.searchParams.delete( 'ceaw_adminbar' );
		url.searchParams.delete( 'ceaw_admin_preview' );
		url.searchParams.delete( 'ceaw_admin_preview_id' );
		window.history.replaceState(
			window.history.state,
			'',
			`${ url.pathname }${ url.search }${ url.hash }`
		);
	} catch ( error ) {
		void error;
	}
};

const request = async ( path, options = {} ) => {
	const response = await window.fetch( `${ boot.restUrl || '' }${ path }`, {
		credentials: 'same-origin',
		...options,
		headers: {
			'Content-Type': 'application/json',
			...( boot.nonce ? { 'X-WP-Nonce': boot.nonce } : {} ),
			...( options.headers || {} ),
		},
	} );
	const payload = await response.json().catch( () => ( {} ) );

	if ( ! response.ok ) {
		throw new Error(
			payload.message ||
				__( 'AWAC could not start the runner.', 'coderembassy-awac' )
		);
	}

	return payload;
};

const runInitialScan = async ( session ) => {
	if ( ! window.axe || typeof window.axe.run !== 'function' ) {
		throw new Error(
			__(
				'The bundled accessibility engine could not be loaded.',
				'coderembassy-awac'
			)
		);
	}

	const axeResults = await window.axe.run( document, {
		runOnly: { type: 'tag', values: [ 'wcag2a', 'wcag2aa' ] },
	} );
	const custom = runCustomRules( document );
	let markupContext = 'unknown';
	if (
		document.querySelector(
			'[data-block-name^="woocommerce/"], .wc-block-components'
		)
	) {
		markupContext = 'blocks';
	} else if (
		document.querySelector(
			'.woocommerce, form.cart, .woocommerce-cart-form'
		)
	) {
		markupContext = 'classic';
	}

	const results = { axe: axeResults, custom };
	for ( const extension of window.ceawRunnerExtensions || [] ) {
		if ( typeof extension !== 'function' ) {
			continue;
		}
		const extensionResults = extension( document, {
			pageType: boot.pageType,
			markupContext,
		} );
		if ( extensionResults && typeof extensionResults === 'object' ) {
			Object.assign( results, extensionResults );
		}
	}

	return request( `/runner/sessions/${ session.session_id }/scan`, {
		method: 'POST',
		headers: { 'X-CEAW-Runner-Credential': session.credential },
		body: JSON.stringify( {
			session_id: session.session_id,
			page_url: boot.pageUrl,
			scenario: 'initial',
			viewport: boot.viewport || 'desktop',
			markup_context: markupContext,
			final: true,
			results,
		} ),
	} );
};

const renderPanel = () => {
	const panel = document.createElement( 'aside' );
	panel.className = 'ceaw-runner-panel';
	panel.setAttribute( 'aria-labelledby', 'ceaw-runner-title' );
	panel.innerHTML =
		'<div class="ceaw-runner-panel__mark" aria-hidden="true">CE</div><div><p class="ceaw-runner-panel__eyebrow"></p><h2 id="ceaw-runner-title"></h2><p class="ceaw-runner-panel__status" role="status" aria-live="polite"></p></div><button type="button" class="ceaw-runner-panel__close"></button>';
	panel.querySelector( '.ceaw-runner-panel__eyebrow' ).textContent = __(
		'Accessibility for WooCommerce',
		'coderembassy-awac'
	);
	panel.querySelector( 'h2' ).textContent = __(
		'AWAC runner',
		'coderembassy-awac'
	);
	panel.querySelector( '.ceaw-runner-panel__status' ).textContent = __(
		'Verifying the secure runner connection…',
		'coderembassy-awac'
	);
	panel.querySelector( '.ceaw-runner-panel__close' ).textContent = __(
		'Close',
		'coderembassy-awac'
	);
	document.body.appendChild( panel );

	return panel;
};

const notifyParent = ( type, sessionId = '', message = '' ) => {
	if (
		'iframe' !== boot.mode ||
		window.parent === window ||
		! boot.parentOrigin
	) {
		return;
	}
	window.parent.postMessage(
		createRunnerMessage( type, {
			invitationId: boot.invitationId || '',
			sessionId,
			mode: boot.mode,
			message,
		} ),
		boot.parentOrigin
	);
};

const waitForAdminPreviewSession = () =>
	new Promise( ( resolve, reject ) => {
		const cleanup = () => {
			window.removeEventListener( 'message', onMessage );
			window.clearTimeout( timeoutId );
		};
		const onMessage = ( event ) => {
			if (
				! isTrustedAdminPreviewSession( event, {
					origin: boot.parentOrigin,
					source: window.parent,
					invitationId: boot.invitationId || '',
				} )
			) {
				return;
			}

			cleanup();
			resolve( {
				session_id: event.data.sessionId,
				credential: event.data.credential,
			} );
		};

		const timeoutId = window.setTimeout( () => {
			cleanup();
			reject(
				new Error(
					__(
						'The admin preview session handoff timed out.',
						'coderembassy-awac'
					)
				)
			);
		}, 10000 );
		window.addEventListener( 'message', onMessage );
	} );

const start = async () => {
	stripTransportParameters();
	const panel = renderPanel();
	const status = panel.querySelector( '.ceaw-runner-panel__status' );
	let session = null;

	panel
		.querySelector( '.ceaw-runner-panel__close' )
		.addEventListener( 'click', async () => {
			if ( session ) {
				try {
					await request(
						`/runner/sessions/${ session.session_id }/events`,
						{
							method: 'POST',
							headers: {
								'X-CEAW-Runner-Credential': session.credential,
							},
							body: JSON.stringify( {
								session_id: session.session_id,
								page_url: boot.pageUrl,
								state: 'closed',
								error_code: '',
							} ),
						}
					);
				} catch ( error ) {
					void error;
				}
			}
			notifyParent( 'closed', session?.session_id || '' );
			panel.remove();
		} );

	try {
		if ( 'adminbar' === boot.mode ) {
			session = await request( '/runner/adminbar', {
				method: 'POST',
				body: JSON.stringify( {
					page_url: boot.pageUrl,
					viewport: boot.viewport || 'desktop',
				} ),
			} );
		} else if ( boot.adminPreview ) {
			session = await waitForAdminPreviewSession();
		} else {
			session = await request( '/runner/redeem', {
				method: 'POST',
				body: JSON.stringify( {
					token: boot.token,
					page_url: boot.pageUrl,
				} ),
			} );
		}

		const result = await request(
			`/runner/sessions/${ session.session_id }/events`,
			{
				method: 'POST',
				headers: { 'X-CEAW-Runner-Credential': session.credential },
				body: JSON.stringify( {
					session_id: session.session_id,
					page_url: boot.pageUrl,
					state: 'ready',
					error_code: '',
				} ),
			}
		);
		status.textContent = result.message;
		panel.classList.add( 'is-ready' );
		notifyParent( 'ready', session.session_id, result.message );
		const scan = await runInitialScan( session );
		const total = Object.values( scan.counts || {} ).reduce(
			( sum, count ) => sum + Number( count || 0 ),
			0
		);
		status.textContent = total
			? __(
					'Initial page scan stored. Review the reported accessibility issues in AWAC.',
					'coderembassy-awac'
			  )
			: __(
					'Initial page scan stored. No automated issues were found on this page.',
					'coderembassy-awac'
			  );
		panel.classList.add( 'is-complete' );
	} catch ( error ) {
		status.textContent =
			error.message ||
			__( 'The runner connection failed.', 'coderembassy-awac' );
		panel.classList.add( 'is-error' );
		notifyParent( 'failed', session?.session_id || '', status.textContent );
	}
};

if ( boot.mode ) {
	if ( 'loading' === document.readyState ) {
		document.addEventListener( 'DOMContentLoaded', start, { once: true } );
	} else {
		start();
	}
}
