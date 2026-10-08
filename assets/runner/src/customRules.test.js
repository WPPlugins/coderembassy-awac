import { runCustomRules } from './customRules';

describe( 'WooCommerce Tier-1 rules', () => {
	afterEach( () => {
		document.body.innerHTML = '';
	} );

	it( 'reports the four static WooCommerce accessibility gaps', () => {
		document.body.innerHTML = `
			<div class="widget_shopping_cart_content"></div>
			<input class="qty" type="number">
			<form class="variations_form"><div class="variations"><select></select></div></form>
			<a class="add_to_cart_button">Add to cart</a>
			<a class="add_to_cart_button">Add to cart</a>
		`;

		expect( runCustomRules() ).toEqual(
			expect.arrayContaining( [
				expect.objectContaining( {
					rule_id: 'ceaw-wc-cart-fragments-live',
				} ),
				expect.objectContaining( {
					rule_id: 'ceaw-wc-quantity-label',
				} ),
				expect.objectContaining( {
					rule_id: 'ceaw-wc-variation-group',
				} ),
				expect.objectContaining( {
					rule_id: 'ceaw-wc-loop-add-to-cart-name',
					fixable: true,
				} ),
				expect.objectContaining( {
					rule_id: 'ceaw-wc-quantity-label',
					fixable: true,
				} ),
			] )
		);
	} );

	it( 'does not report a properly labelled quantity input or grouped variation', () => {
		document.body.innerHTML = `
			<label for="qty">Quantity</label><input id="qty" class="qty" type="number">
			<form class="variations_form"><div class="variations"><fieldset><legend>Colour</legend><select></select></fieldset></div></form>
		`;

		const ruleIds = runCustomRules().map( ( finding ) => finding.rule_id );
		expect( ruleIds ).not.toContain( 'ceaw-wc-quantity-label' );
		expect( ruleIds ).not.toContain( 'ceaw-wc-variation-group' );
	} );
} );
