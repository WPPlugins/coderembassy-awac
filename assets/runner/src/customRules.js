/**
 * Static WooCommerce-aware checks that complement axe's snapshot rules.
 */

const targetFor = ( element ) => {
	if ( element.id ) {
		return `#${ element.id }`;
	}
	const classes = Array.from( element.classList || [] ).slice( 0, 2 );
	return `${ element.tagName.toLowerCase() }${ classes
		.map( ( name ) => `.${ name }` )
		.join( '' ) }`;
};

const accessibleName = ( element ) => {
	const labelledBy = element.getAttribute( 'aria-labelledby' );
	if ( labelledBy ) {
		return labelledBy
			.split( /\s+/ )
			.map( ( id ) => document.getElementById( id )?.textContent || '' )
			.join( ' ' )
			.trim();
	}

	return (
		element.getAttribute( 'aria-label' ) ||
		element.textContent ||
		element.getAttribute( 'title' ) ||
		''
	)
		.replace( /\s+/g, ' ' )
		.trim();
};

const hasLabel = ( input ) => {
	if (
		input.getAttribute( 'aria-label' ) ||
		input.getAttribute( 'aria-labelledby' )
	) {
		return true;
	}
	if (
		input.id &&
		document.querySelector(
			`label[for="${ input.id.replace( /"/g, '\\"' ) }"]`
		)
	) {
		return true;
	}
	return Boolean( input.closest( 'label' ) );
};

const finding = ( ruleId, impact, wcagTags, elements, summary ) => ( {
	rule_id: ruleId,
	impact,
	wcag_tags: wcagTags,
	targets: elements.map( targetFor ),
	html: elements[ 0 ]?.outerHTML || '',
	failure_summary: summary,
	help_url: '',
	fixable: [
		'ceaw-wc-quantity-label',
		'ceaw-wc-loop-add-to-cart-name',
	].includes( ruleId ),
} );

export function runCustomRules( root = document ) {
	const findings = [];

	const cartFragments = Array.from(
		root.querySelectorAll(
			'[data-cart-fragments], .wc-cart-fragments, #wc-cart-fragments, .widget_shopping_cart_content'
		)
	);
	const fragmentsWithoutLiveRegion = cartFragments.filter(
		( element ) =>
			! element.closest( '[aria-live], [role="status"], [role="alert"]' )
	);
	if ( fragmentsWithoutLiveRegion.length ) {
		findings.push(
			finding(
				'ceaw-wc-cart-fragments-live',
				'moderate',
				[ 'wcag413' ],
				fragmentsWithoutLiveRegion,
				'Cart-fragments content changes without a live region for assistive technology.'
			)
		);
	}

	const quantityInputs = Array.from(
		root.querySelectorAll(
			'input.qty, input.quantity, input[name*="[qty]"]'
		)
	).filter( ( input ) => 'hidden' !== input.type && ! hasLabel( input ) );
	if ( quantityInputs.length ) {
		findings.push(
			finding(
				'ceaw-wc-quantity-label',
				'serious',
				[ 'wcag111' ],
				quantityInputs,
				'WooCommerce quantity inputs need an associated accessible label.'
			)
		);
	}

	const variationForms = Array.from(
		root.querySelectorAll( 'form.variations_form' )
	);
	const ungroupedVariations = variationForms.filter( ( form ) => {
		const variationFields = form.querySelector( '.variations' );
		if ( ! variationFields ) {
			return false;
		}
		return ! variationFields.querySelector(
			'fieldset legend, [role="group"][aria-labelledby], [role="group"] legend'
		);
	} );
	if ( ungroupedVariations.length ) {
		findings.push(
			finding(
				'ceaw-wc-variation-group',
				'serious',
				[ 'wcag131' ],
				ungroupedVariations,
				'Variation controls need an accessible grouping and legend.'
			)
		);
	}

	const addToCart = Array.from(
		root.querySelectorAll(
			'a.add_to_cart_button, button.add_to_cart_button, a.ajax_add_to_cart, button.ajax_add_to_cart'
		)
	);
	const names = new Map();
	addToCart.forEach( ( element ) => {
		const name = accessibleName( element ).toLowerCase();
		if ( name ) {
			names.set( name, [ ...( names.get( name ) || [] ), element ] );
		}
	} );
	const duplicateLinks = Array.from( names.entries() )
		.filter(
			( [ name, elements ] ) =>
				elements.length > 1 &&
				[ 'add to cart', 'select options', 'read more' ].includes(
					name
				)
		)
		.flatMap( ( [ , elements ] ) => elements );
	if ( duplicateLinks.length ) {
		findings.push(
			finding(
				'ceaw-wc-loop-add-to-cart-name',
				'serious',
				[ 'wcag412' ],
				duplicateLinks,
				'Loop add-to-cart controls use identical names without product context.'
			)
		);
	}

	return findings;
}
