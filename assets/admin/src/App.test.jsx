import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import App from './App';

expect.extend( toHaveNoViolations );

const response = ( payload ) => ( {
	ok: true,
	status: 200,
	json: async () => payload,
} );

describe( 'AWAC admin shell', () => {
	beforeEach( () => {
		window.location.hash = '';
		window.ceawAdminExtensions = [];
		window.ceawAdminDashboardBadges = [];
		window.localStorage.clear();
		window.ceawBoot = { restUrl: '/wp-json/ceaw/v1', nonce: 'test' };
		window.requestAnimationFrame = ( callback ) => callback();
		window.fetch = jest
			.fn()
			.mockResolvedValueOnce( response( { settings: { retention_days: 365, default_viewport: 'desktop', safe_product_id: 0 }, meta: {} } ) )
			.mockResolvedValueOnce( response( { items: [], total: 0, page: 1, per_page: 10, total_pages: 0 } ) )
			.mockResolvedValueOnce( response( { items: [] } ) )
			.mockResolvedValue( response( { items: [] } ) );
	} );

	it( 'renders a neutral active add-on badge with its supplied version', async () => {
		window.ceawAdminDashboardBadges.push( {
			id: 'review-addon',
			label: 'Review add-on active',
			version: 'v1.4.2',
		} );

		render( <App boot={ { version: '0.3.2' } } /> );

		await screen.findByText( 'No scan runs yet' );
		const statuses = screen.getByLabelText( 'Active extensions' );
		expect( statuses ).toHaveTextContent( 'Review add-on active' );
		expect( statuses ).toHaveTextContent( 'v1.4.2' );
	} );

	it( 'renders an active add-on extension inside the shared dashboard', async () => {
		const ReviewIcon = () => <svg data-testid="review-extension-icon" />;
		window.ceawAdminExtensions.push( {
			id: 'review-extension',
			label: 'Review extension',
			after: 'issues',
			icon: ReviewIcon,
			component: () => <section><h2>Integrated review workspace</h2></section>,
			boot: { safeMode: false },
		} );
		window.location.hash = '#/review-extension';

		render( <App boot={ { version: '0.3.1' } } /> );

		expect( await screen.findByRole( 'heading', { name: 'Integrated review workspace', level: 2 } ) ).toBeInTheDocument();
		expect( screen.getByRole( 'link', { name: 'Review extension' } ) ).toHaveAttribute( 'aria-current', 'page' );
		expect( screen.getByTestId( 'review-extension-icon' ) ).toBeInTheDocument();
	} );

	it( 'renders policy-clean free navigation and no automated axe violations', async () => {
		const { container } = render( <App boot={ { version: '0.2.0', user: { displayName: 'Admin' } } } /> );

		await screen.findByText( 'No scan runs yet' );
		expect( screen.getByRole( 'navigation', { name: 'AWAC sections' } ) ).toBeInTheDocument();
		expect( screen.queryByRole( 'link', { name: 'Fixes' } ) ).not.toBeInTheDocument();
		expect( screen.queryByRole( 'link', { name: 'Alt Review' } ) ).not.toBeInTheDocument();
		expect( screen.queryByText( 'Free', { exact: true } ) ).not.toBeInTheDocument();
		expect( screen.getAllByRole( 'link' ) ).toHaveLength( 11 );
		expect( await axe( container ) ).toHaveNoViolations();
	} );

	it( 'falls back to Dashboard for an unknown route', async () => {
		window.location.hash = '#/unknown-route';
		render( <App boot={ { version: '0.2.0' } } /> );

		await screen.findByText( 'No scan runs yet' );
		expect( screen.getByRole( 'heading', { name: 'Dashboard', level: 1 } ) ).toBeInTheDocument();
	} );

	it( 'refreshes Dashboard counts when returning from Audit without a page reload', async () => {
		let scans = 7;
		let barriers = 28;
		window.fetch = jest.fn( ( url ) => {
			if ( url.endsWith( '/settings' ) ) return Promise.resolve( response( { settings: { retention_days: 365, default_viewport: 'desktop', safe_product_id: 0 } } ) );
			if ( url.includes( '/scan-runs?' ) ) return Promise.resolve( response( { items: [], total: scans } ) );
			if ( url.endsWith( '/runner/safe-products' ) ) return Promise.resolve( response( { items: [] } ) );
			if ( url.endsWith( '/issues/summary' ) ) return Promise.resolve( response( { open_issues: barriers } ) );
			return Promise.resolve( response( { items: [] } ) );
		} );

		render( <App boot={ { siteUrl: 'https://shop.example/', siteOrigin: 'https://shop.example' } } /> );
		const summary = await screen.findByRole( 'group', { name: 'Audit readiness' } );
		await waitFor( () => expect( summary ).toHaveTextContent( '28' ) );

		window.location.hash = '#/audit';
		fireEvent( window, new Event( 'hashchange' ) );
		await screen.findByRole( 'heading', { name: 'Prepare an accessibility audit' } );
		scans = 13;
		barriers = 46;
		window.location.hash = '#/dashboard';
		fireEvent( window, new Event( 'hashchange' ) );

		await waitFor( () => expect( screen.getByRole( 'group', { name: 'Audit readiness' } ) ).toHaveTextContent( '46' ) );
		expect( screen.getByRole( 'group', { name: 'Audit readiness' } ) ).toHaveTextContent( '13' );
	} );

	it( 'uses the supplied light and dark logos with the appearance toggle', async () => {
		const { container } = render( <App boot={ { version: '0.2.0', logoLight: '/logo-light.png', logoDark: '/logo-dark.png' } } /> );
		await screen.findByText( 'No scan runs yet' );

		const logo = screen.getByRole( 'img', { name: 'CoderEmbassy' } );
		expect( logo ).toHaveAttribute( 'src', '/logo-light.png' );

		fireEvent.click( screen.getByRole( 'button', { name: 'Use dark appearance' } ) );

		expect( logo ).toHaveAttribute( 'src', '/logo-dark.png' );
		expect( screen.getByRole( 'button', { name: 'Use light appearance' } ) ).toHaveAttribute( 'aria-pressed', 'true' );
		expect( await axe( container ) ).toHaveNoViolations();
	} );

	it( 'renders the initial scanning workspace', async () => {
		window.location.hash = '#/audit';
		const { container } = render( <App boot={ { version: '0.3.0', siteUrl: 'https://shop.example/', siteOrigin: 'https://shop.example' } } /> );

		await screen.findByRole( 'heading', { name: 'Prepare an accessibility audit' } );
		expect( screen.getByText( 'AWAC stores an initial accessibility scan for each page you audit' ) ).toBeInTheDocument();
		expect( screen.getByRole( 'button', { name: 'Create private runner link' } ) ).toBeInTheDocument();
		expect( screen.getByRole( 'button', { name: 'Test admin preview connection' } ) ).toBeInTheDocument();
		expect( screen.getByText( /AWAC runs bundled axe checks and WooCommerce-aware static rules locally/ ) ).toBeInTheDocument();
		expect( await axe( container ) ).toHaveNoViolations();
	} );

	it( 'renders the Free Help workspace with workflow guidance', async () => {
		window.location.hash = '#/help';
		const { container } = render( <App boot={ { version: '0.3.0' } } /> );

		await screen.findByRole( 'heading', { name: 'Help', level: 2 } );
		expect( screen.getByText( 'Run your first audit' ) ).toBeInTheDocument();
		expect( screen.getByRole( 'link', { name: /Open Audit/ } ) ).toHaveAttribute( 'href', '#/audit' );
		expect( await axe( container ) ).toHaveNoViolations();
	} );

	it( 'renders the evidence-first Free report workspace', async () => {
		window.location.hash = '#/reports';
		window.fetch = jest
			.fn()
			.mockResolvedValueOnce( response( { settings: { retention_days: 365, default_viewport: 'desktop', safe_product_id: 0 }, meta: {} } ) )
			.mockResolvedValueOnce( response( { items: [], total: 0, page: 1, per_page: 10, total_pages: 0 } ) )
			.mockResolvedValueOnce( response( { items: [] } ) )
			.mockResolvedValueOnce( response( { open_issues: 0, open_critical: 0, new_regressions: 0, affected_pages: 0 } ) )
			.mockResolvedValueOnce( response( { meta: { generated_at: '2026-07-19T00:00:00Z' }, scope: { findings_total: 0, runs_total: 0 }, summary: { open_issues: 0, open_critical: 0, new_regressions: 0, affected_pages: 0 }, findings: [], change_history: [], manual_checks: { items: [], summary: { pass: 0 }, total: 0 }, limitations: [] } ) );

		const { container } = render( <App boot={ { version: '0.3.0' } } /> );

		await screen.findByRole( 'heading', { name: 'Accessibility progress report', level: 2 } );
		expect( screen.getByText( 'Reports describe evidence, not compliance' ) ).toBeInTheDocument();
		expect( screen.getByText( 'No scan findings have been recorded yet.' ) ).toBeInTheDocument();
		expect( screen.queryByText( 'Coming later' ) ).not.toBeInTheDocument();
		expect( await axe( container ) ).toHaveNoViolations();
	} );

	it( 'traps the mobile menu context and restores focus on Escape', async () => {
		render( <App boot={ { version: '0.2.0' } } /> );
		await screen.findByText( 'No scan runs yet' );

		const trigger = screen.getByRole( 'button', { name: 'Open navigation' } );
		fireEvent.click( trigger );

		expect( trigger ).toHaveAttribute( 'aria-expanded', 'true' );
		expect( document.getElementById( 'ceaw-main' ) ).toHaveAttribute( 'inert' );

		fireEvent.keyDown( document, { key: 'Escape' } );

		await waitFor( () => expect( trigger ).toHaveFocus() );
		expect( trigger ).toHaveAttribute( 'aria-expanded', 'false' );
		expect( document.getElementById( 'ceaw-main' ) ).not.toHaveAttribute( 'inert' );
	} );
} );
