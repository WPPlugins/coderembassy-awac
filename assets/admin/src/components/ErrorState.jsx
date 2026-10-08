/**
 * Friendly recoverable REST error.
 */
import { __ } from '@wordpress/i18n';
import { RefreshCw, TriangleAlert } from 'lucide-react';

export default function ErrorState( { message, onRetry } ) {
	return (
		<div className="ceaw-error" role="alert">
			<TriangleAlert size={ 20 } aria-hidden="true" />
			<div><strong>{ __( 'AWAC could not load this screen', 'coderembassy-awac' ) }</strong><p>{ message }</p></div>
			<button type="button" className="ceaw-button" onClick={ onRetry }><RefreshCw size={ 16 } aria-hidden="true" />{ __( 'Retry', 'coderembassy-awac' ) }</button>
		</div>
	);
}
