import { render, screen } from '@testing-library/react';
import Issues from './Issues';
import { fetchIssues } from '../api';

jest.mock( '../api', () => ( {
	fetchIssues: jest.fn(),
	friendlyError: jest.fn( error => error.message ),
} ) );

it( 'shows entity-encoded redacted HTML as readable, inert code', async () => {
	fetchIssues.mockResolvedValue( {
		total: 1,
		items: [ {
			id: 1,
			rule_id: 'ceaw-wc-variation-group',
			rule_source: 'ceaw',
			impact: 'serious',
			lifecycle_status: 'open',
			html_excerpt: '&lt;form class=&quot;variations_form&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;&lt;/form&gt;',
			wcag_tags: [],
		} ],
	} );

	const { container } = render( <Issues /> );
	await screen.findByRole( 'heading', { name: 'ceaw-wc-variation-group' } );
	expect( container.querySelector( '.ceaw-issue-evidence pre' ) ).toHaveTextContent( '<form class="variations_form"><script>alert(1)</script></form>' );
	expect( container.querySelector( '.ceaw-issue-evidence script' ) ).toBeNull();
} );

it( 'decodes a twice-encoded excerpt without interpreting its markup', async () => {
	fetchIssues.mockResolvedValue( {
		total: 1,
		items: [ {
			id: 2,
			rule_id: 'ceaw-wc-variation-group',
			rule_source: 'ceaw',
			impact: 'serious',
			lifecycle_status: 'open',
			html_excerpt: '&amp;lt;form class=&amp;quot;variations_form&amp;quot;&amp;gt;',
			wcag_tags: [],
		} ],
	} );

	const { container } = render( <Issues /> );
	await screen.findByRole( 'heading', { name: 'ceaw-wc-variation-group' } );
	expect( container.querySelector( '.ceaw-issue-evidence pre' ) ).toHaveTextContent( '<form class="variations_form">' );
	expect( container.querySelector( '.ceaw-issue-evidence form' ) ).toBeNull();
} );
