/**
 * AWAC admin entrypoint.
 */
import { createRoot } from '@wordpress/element';
import App from './App';
import './style.css';

const mount = document.getElementById( 'ceaw-app' );

if ( mount ) {
	createRoot( mount ).render( <App boot={ window.ceawBoot || {} } /> );
}
