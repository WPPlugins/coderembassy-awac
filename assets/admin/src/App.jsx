/**
 * Accessible AWAC application shell and shared data lifecycle.
 */
import { useCallback, useEffect, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { fetchIssueSummary, fetchSafeProducts, fetchScanRuns, fetchSettings, friendlyError, saveSettings } from './api';
import ErrorState from './components/ErrorState';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import { getAdminExtension, getDashboardBadges, getNavItem, readRoute } from './navigation';
import Dashboard from './views/Dashboard';
import Audit from './views/Audit';
import Issues from './views/Issues';
import Help from './views/Help';
import ManualChecks from './views/ManualChecks';
import Placeholder from './views/Placeholder';
import Reports from './views/Reports';
import SettingsView from './views/Settings';
import Statement from './views/Statement';

const THEME_KEY = 'ceaw_admin_theme';

const readTheme = () => {
	try {
		return window.localStorage.getItem( THEME_KEY ) === 'dark' ? 'dark' : 'light';
	} catch ( error ) {
		void error;
		return 'light';
	}
};

export default function App( { boot } ) {
	const [ route, setRoute ] = useState( readRoute );
	const [ theme, setTheme ] = useState( readTheme );
	const [ settingsPayload, setSettingsPayload ] = useState( null );
	const [ runs, setRuns ] = useState( [] );
	const [ runTotal, setRunTotal ] = useState( 0 );
	const [ safeProducts, setSafeProducts ] = useState( [] );
	const [ issueSummary, setIssueSummary ] = useState( null );
	const [ loading, setLoading ] = useState( true );
	const [ error, setError ] = useState( '' );
	const [ saving, setSaving ] = useState( false );
	const [ mobileOpen, setMobileOpen ] = useState( false );
	const [ routeAnnouncement, setRouteAnnouncement ] = useState( '' );
	const initialRoute = useRef( true );
	const dashboardRouteInitialized = useRef( false );
	const loadSequence = useRef( 0 );

	const load = useCallback( async () => {
		const sequence = ++loadSequence.current;
		setLoading( true );
		setError( '' );
		try {
			const [ settingsResponse, runsResponse, productsResponse, issueSummaryResponse ] = await Promise.all( [ fetchSettings(), fetchScanRuns(), fetchSafeProducts(), fetchIssueSummary() ] );
			if ( sequence !== loadSequence.current ) return;
			setSettingsPayload( settingsResponse );
			setRuns( Array.isArray( runsResponse.items ) ? runsResponse.items : [] );
			setRunTotal( Number.isInteger( runsResponse.total ) ? runsResponse.total : 0 );
			setSafeProducts( Array.isArray( productsResponse.items ) ? productsResponse.items : [] );
			setIssueSummary( issueSummaryResponse || null );
		} catch ( requestError ) {
			if ( sequence === loadSequence.current ) setError( friendlyError( requestError ) );
		} finally {
			if ( sequence === loadSequence.current ) setLoading( false );
		}
	}, [] );

	useEffect( () => { load(); }, [ load ] );
	useEffect( () => {
		if ( ! dashboardRouteInitialized.current ) {
			dashboardRouteInitialized.current = true;
			return;
		}
		if ( route === 'dashboard' ) load();
	}, [ route, load ] );
	useEffect( () => {
		if ( route !== 'dashboard' ) return undefined;
		const refreshWhenVisible = () => {
			if ( document.visibilityState === 'visible' ) load();
		};
		document.addEventListener( 'visibilitychange', refreshWhenVisible );
		return () => document.removeEventListener( 'visibilitychange', refreshWhenVisible );
	}, [ route, load ] );
	useEffect( () => {
		const onHashChange = () => setRoute( readRoute() );
		window.addEventListener( 'hashchange', onHashChange );
		onHashChange();
		return () => window.removeEventListener( 'hashchange', onHashChange );
	}, [] );
	useEffect( () => {
		setMobileOpen( false );
		const title = getNavItem( route ).label();
		setRouteAnnouncement( sprintf( __( '%s section loaded.', 'coderembassy-awac' ), title ) );
		if ( initialRoute.current ) {
			initialRoute.current = false;
			return;
		}
		window.requestAnimationFrame( () => document.getElementById( 'ceaw-page-title' )?.focus() );
	}, [ route ] );
	useEffect( () => {
		const root = document.getElementById( 'ceaw-app' );
		root?.setAttribute( 'data-theme', theme );
		try {
			window.localStorage.setItem( THEME_KEY, theme );
		} catch ( error ) {
			void error;
		}
	}, [ theme ] );

	const closeMobile = useCallback( ( restoreFocus = false ) => {
		setMobileOpen( false );
		if ( restoreFocus ) window.setTimeout( () => document.getElementById( 'ceaw-mobile-menu-trigger' )?.focus(), 40 );
	}, [] );

	useEffect( () => {
		if ( ! mobileOpen ) return undefined;
		const panel = document.getElementById( 'ceaw-mobile-navigation' );
		const main = document.getElementById( 'ceaw-main' );
		const previousOverflow = document.body.style.overflow;
		const selector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
		const onKeyDown = ( event ) => {
			if ( event.key === 'Escape' ) { closeMobile( true ); return; }
			if ( event.key !== 'Tab' ) return;
			const focusable = Array.from( panel?.querySelectorAll( selector ) || [] );
			if ( focusable.length === 0 ) return;
			const first = focusable[ 0 ];
			const last = focusable[ focusable.length - 1 ];
			if ( event.shiftKey && document.activeElement === first ) { event.preventDefault(); last.focus(); }
			if ( ! event.shiftKey && document.activeElement === last ) { event.preventDefault(); first.focus(); }
		};

		document.body.style.overflow = 'hidden';
		main?.setAttribute( 'inert', '' );
		main?.setAttribute( 'aria-hidden', 'true' );
		document.addEventListener( 'keydown', onKeyDown );
		const timer = window.setTimeout( () => panel?.querySelector( '.ceaw-sidebar__close' )?.focus(), 40 );
		return () => {
			window.clearTimeout( timer );
			document.body.style.overflow = previousOverflow;
			main?.removeAttribute( 'inert' );
			main?.removeAttribute( 'aria-hidden' );
			document.removeEventListener( 'keydown', onKeyDown );
		};
	}, [ closeMobile, mobileOpen ] );

	const updateSettings = async ( patch ) => {
		setSaving( true );
		setError( '' );
		try { setSettingsPayload( await saveSettings( patch ) ); return true; }
		catch ( requestError ) { setError( friendlyError( requestError ) ); return false; }
		finally { setSaving( false ); }
	};

	let view = <Placeholder route={ route } />;
	const extension = getAdminExtension( route );
	if ( extension ) {
		const ExtensionComponent = extension.component;
		view = <ExtensionComponent boot={ extension.boot || {} } />;
	}
	if ( route === 'dashboard' ) view = <Dashboard runs={ runs } runTotal={ runTotal } settings={ settingsPayload?.settings } issueSummary={ issueSummary } loading={ loading } extensionBadges={ getDashboardBadges() } />;
	if ( route === 'audit' ) view = <Audit boot={ boot } settings={ settingsPayload?.settings } />;
	if ( route === 'issues' ) view = <Issues />;
	if ( route === 'manual-checks' ) view = <ManualChecks />;
	if ( route === 'statement' ) view = <Statement />;
	if ( route === 'help' ) view = <Help />;
	if ( route === 'reports' ) view = <Reports />;
	if ( route === 'settings' ) view = <SettingsView settings={ settingsPayload?.settings } safeProducts={ safeProducts } busy={ saving } onSave={ updateSettings } />;

	return (
		<>
			<a className="ceaw-skip-link" href="#ceaw-main">{ __( 'Skip to AWAC content', 'coderembassy-awac' ) }</a>
			<div className="screen-reader-text" role="status" aria-live="polite" aria-atomic="true">{ routeAnnouncement }</div>
			<div className="ceaw-shell">
				<Sidebar route={ route } theme={ theme } boot={ boot } mobileOpen={ mobileOpen } onDismiss={ () => closeMobile( true ) } onNavigate={ () => closeMobile() } />
				<main id="ceaw-main" className="ceaw-main" tabIndex="-1">
					<Topbar route={ route } theme={ theme } boot={ boot } mobileOpen={ mobileOpen } onOpenMenu={ () => setMobileOpen( true ) } onToggleTheme={ () => setTheme( currentTheme => currentTheme === 'dark' ? 'light' : 'dark' ) } />
					<div className="ceaw-content">{ error && <ErrorState message={ error } onRetry={ load } /> }{ view }</div>
				</main>
			</div>
		</>
	);
}
