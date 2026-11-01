import fs from 'fs';
import path from 'path';

const stylesheet = fs.readFileSync(
	path.resolve( __dirname, 'style.css' ),
	'utf8'
);

const blockFor = ( selector ) => {
	const escaped = selector.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' );
	const match = stylesheet.match(
		new RegExp( `${ escaped }\\s*\\{([^}]+)\\}` )
	);

	if ( ! match ) {
		throw new Error( `Missing CSS block for ${ selector }` );
	}

	return match[ 1 ];
};

const variableFrom = ( block, name ) => {
	const match = block.match(
		new RegExp( `${ name }:\\s*(#[0-9a-f]{6})`, 'i' )
	);

	if ( ! match ) {
		throw new Error( `Missing ${ name } theme token` );
	}

	return match[ 1 ];
};

const relativeLuminance = ( hex ) => {
	const channels = hex
		.slice( 1 )
		.match( /.{2}/g )
		.map( ( part ) => {
			const value = parseInt( part, 16 ) / 255;
			return value <= 0.03928
				? value / 12.92
				: ( ( value + 0.055 ) / 1.055 ) ** 2.4;
		} );

	return (
		0.2126 * channels[ 0 ] + 0.7152 * channels[ 1 ] + 0.0722 * channels[ 2 ]
	);
};

const contrastRatio = ( foreground, background ) => {
	const values = [
		relativeLuminance( foreground ),
		relativeLuminance( background ),
	].sort( ( a, b ) => b - a );
	return ( values[ 0 ] + 0.05 ) / ( values[ 1 ] + 0.05 );
};

describe( 'AWAC theme color contract', () => {
	it( 'hides foreign WordPress notices only on the AWAC screen', () => {
		expect( stylesheet ).toMatch(
			/body\.ceaw-admin-screen #wpbody-content > \.notice:not\(\.ceaw-admin-notice\),[\s\S]+body\.ceaw-admin-screen \.ceaw-app \.e-notice:not\(\.ceaw-admin-notice\)\s*\{[\s\S]*?display:\s*none\s*!important;/
		);
	} );

	it.each( [
		[ 'light', '.ceaw-app' ],
		[ 'dark', '.ceaw-app[data-theme="dark"]' ],
	] )(
		'keeps %s text tokens readable on page and surface backgrounds',
		( appearance, selector ) => {
			const block = blockFor( selector );
			const backgrounds = [
				variableFrom( block, '--ceaw-bg' ),
				variableFrom( block, '--ceaw-surface' ),
				variableFrom( block, '--ceaw-surface-raised' ),
			];

			for ( const token of [
				'--ceaw-text',
				'--ceaw-heading',
				'--ceaw-muted',
				'--ceaw-link',
			] ) {
				const foreground = variableFrom( block, token );
				for ( const background of backgrounds ) {
					expect(
						contrastRatio( foreground, background )
					).toBeGreaterThanOrEqual( 4.5 );
				}
			}

			expect(
				contrastRatio(
					variableFrom( block, '--ceaw-action-text' ),
					variableFrom( block, '--ceaw-action' )
				)
			).toBeGreaterThanOrEqual( 4.5 );
			expect(
				contrastRatio(
					variableFrom( block, '--ceaw-action-text' ),
					variableFrom( block, '--ceaw-action-hover' )
				)
			).toBeGreaterThanOrEqual( 4.5 );
		}
	);

	it( 'scopes heading and form text to the active theme tokens', () => {
		expect( stylesheet ).toMatch(
			/\.ceaw-app h1,[\s\S]+\.ceaw-app h6,[\s\S]+\.ceaw-app legend\s*\{[\s\S]*?color:\s*var\(--ceaw-heading\)/
		);
		expect( stylesheet ).toMatch(
			/\.ceaw-app a\s*\{\s*color:\s*var\(--ceaw-link\)/
		);
	} );

	it( 'keeps shared icon rows and statement controls aligned', () => {
		expect( stylesheet ).toMatch(
			/\.ceaw-app \.ceaw-panel-heading h3\s*\{\s*margin:\s*0;/
		);
		expect( stylesheet ).toMatch(
			/\.ceaw-app \.ceaw-notice > svg,[\s\S]+\.ceaw-app \.ceaw-error > svg\s*\{[\s\S]*?flex:\s*0 0 auto;[\s\S]*?margin-top:\s*1px;/
		);
		expect( stylesheet ).toMatch(
			/\.ceaw-app \.ceaw-statement-grid \.ceaw-field input,[\s\S]+\.ceaw-app \.ceaw-statement-grid \.ceaw-field textarea\s*\{[\s\S]*?max-width:\s*none;[\s\S]*?width:\s*100%;/
		);
		expect( stylesheet ).toMatch(
			/\.ceaw-app \.ceaw-readiness-list li > \.ceaw-button\s*\{[\s\S]*?margin-left:\s*auto;/
		);
	} );

	it( 'lets issue filters reflow without forcing horizontal overflow', () => {
		expect( stylesheet ).toMatch(
			/\.ceaw-app \.ceaw-issue-filters__grid\s*\{[\s\S]*?grid-template-columns:\s*repeat\(auto-fit, minmax\(min\(220px, 100%\), 1fr\)\);[\s\S]*?min-width:\s*0;/
		);
		expect( stylesheet ).toMatch(
			/\.ceaw-app \.ceaw-issue-filters \.ceaw-field select\s*\{[\s\S]*?max-width:\s*100%;[\s\S]*?min-width:\s*0;[\s\S]*?width:\s*100%;/
		);
	} );

	it( 'keeps audit target controls inside their responsive grid columns', () => {
		expect( stylesheet ).toMatch(
			/\.ceaw-app \.ceaw-runner-target \.ceaw-field\s*\{[\s\S]*?min-width:\s*0;/
		);
		expect( stylesheet ).toMatch(
			/\.ceaw-app \.ceaw-runner-target \.ceaw-field input,[\s\S]+\.ceaw-app \.ceaw-runner-target \.ceaw-field select,[\s\S]+\.ceaw-app \.ceaw-runner-link input\s*\{[\s\S]*?max-width:\s*none;[\s\S]*?min-width:\s*0;[\s\S]*?width:\s*100%;/
		);
	} );

	it( 'keeps printed reports focused on evidence content', () => {
		expect( stylesheet ).toMatch(
			/@media print[\s\S]*?\.ceaw-app \.ceaw-sidebar[\s\S]*?display:\s*none\s*!important/
		);
		expect( stylesheet ).toMatch(
			/@media print[\s\S]*?\.ceaw-app \.ceaw-report-table-wrap[\s\S]*?overflow:\s*visible/
		);
	} );

	it( 'uses a readable font stack and comfortable base sizing', () => {
		expect( stylesheet ).toMatch(
			/\.ceaw-app\s*\{[\s\S]*?font-family:\s*Inter,[\s\S]*?font-size:\s*15px;[\s\S]*?line-height:\s*1\.55;/
		);
	} );
} );
