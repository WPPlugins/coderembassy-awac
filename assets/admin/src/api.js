/**
 * Small REST client with accessible, human-readable failure messages.
 */
import { __ } from '@wordpress/i18n';

const boot = () => window.ceawBoot || {};

export async function request( path, options = {} ) {
	const response = await window.fetch( `${ boot().restUrl || '' }${ path }`, {
		credentials: 'same-origin',
		...options,
		headers: {
			'Content-Type': 'application/json',
			'X-WP-Nonce': boot().nonce || '',
			...( options.headers || {} ),
		},
	} );
	const payload = await response.json().catch( () => ( {} ) );

	if ( ! response.ok ) {
		const error = new Error(
			payload.message || __( 'The request failed.', 'coderembassy-awac' )
		);
		error.status = response.status;
		error.code = payload.code || '';
		throw error;
	}

	return payload;
}

export const fetchSettings = () => request( '/settings' );
export const fetchScanRuns = () =>
	request( '/scan-runs?per_page=10&order=desc' );
export const fetchSafeProducts = () => request( '/runner/safe-products' );
export const fetchInitialPages = () => request( '/scan/initial-pages' );
export const fetchIssues = ( filters = {} ) => {
	const params = new URLSearchParams( {
		per_page: '50',
		order: 'desc',
		...filters,
	} );
	return request( `/issues?${ params.toString() }` );
};
export const fetchIssueSummary = () => request( '/issues/summary' );
export const fetchReport = () => request( '/report' );
export const fetchManualChecks = () => request( '/manual-checks' );
export const saveManualCheck = ( payload ) =>
	request( '/manual-checks', {
		method: 'POST',
		body: JSON.stringify( payload ),
	} );
export const fetchManualCheckHistory = ( checkKey ) =>
	request( `/manual-checks/${ encodeURIComponent( checkKey ) }/history` );
export const fetchStatement = () => request( '/statement' );
export const saveStatement = ( payload ) =>
	request( '/statement', {
		method: 'POST',
		body: JSON.stringify( payload ),
	} );
export const publishStatement = ( payload ) =>
	request( '/statement/publish', {
		method: 'POST',
		body: JSON.stringify( payload ),
	} );
export const dismissIssue = ( issueId, note ) =>
	request( `/issues/${ issueId }/dismiss`, {
		method: 'POST',
		body: JSON.stringify( { note } ),
	} );
export const reinstateIssue = ( issueId ) =>
	request( `/issues/${ issueId }/reinstate`, {
		method: 'POST',
		body: JSON.stringify( {} ),
	} );
export const saveSettings = ( patch ) =>
	request( '/settings', {
		method: 'POST',
		body: JSON.stringify( patch ),
	} );
export const createRunnerInvitation = ( payload ) =>
	request( '/runner/invitations', {
		method: 'POST',
		body: JSON.stringify( payload ),
	} );
export const redeemAdminPreview = ( token, pageUrl ) =>
	request( '/runner/admin-preview/redeem', {
		method: 'POST',
		body: JSON.stringify( { token, page_url: pageUrl } ),
	} );

export function friendlyError( error ) {
	if ( error?.status === 401 ) {
		return __(
			'Your session has expired. Sign in again, then reload this page.',
			'coderembassy-awac'
		);
	}

	if ( error?.status === 403 ) {
		return __(
			'Your account cannot manage WooCommerce accessibility audits.',
			'coderembassy-awac'
		);
	}

	return (
		error?.message ||
		__( 'AWAC could not connect to WordPress.', 'coderembassy-awac' )
	);
}
