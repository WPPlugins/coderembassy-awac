/**
 * Current section title and session context.
 */
import { __ } from '@wordpress/i18n';
import { Menu, Moon, Sun } from 'lucide-react';
import { getNavItem } from '../navigation';

const initials = ( name ) => {
	const parts = String( name || '' ).trim().split( /\s+/ ).filter( Boolean );
	return parts.slice( 0, 2 ).map( ( part ) => part[ 0 ] ).join( '' ).toUpperCase() || 'AD';
};

export default function Topbar( { route, theme, boot, mobileOpen, onOpenMenu, onToggleTheme } ) {
	const title = getNavItem( route ).label();
	const isDark = theme === 'dark';
	const ThemeIcon = isDark ? Sun : Moon;
	const themeLabel = isDark
		? __( 'Use light appearance', 'coderembassy-awac' )
		: __( 'Use dark appearance', 'coderembassy-awac' );

	return (
		<header className="ceaw-topbar">
			<div className="ceaw-topbar__leading">
				<button id="ceaw-mobile-menu-trigger" type="button" className="ceaw-icon-button ceaw-mobile-menu-trigger" onClick={ onOpenMenu } aria-label={ __( 'Open navigation', 'coderembassy-awac' ) } aria-expanded={ mobileOpen } aria-controls="ceaw-mobile-navigation">
					<Menu size={ 21 } aria-hidden="true" />
				</button>
				<div>
					<p className="ceaw-topbar__eyebrow">{ __( 'Accessibility for WooCommerce', 'coderembassy-awac' ) }</p>
					<h1 id="ceaw-page-title" className="ceaw-topbar__title" tabIndex="-1">{ title }</h1>
				</div>
			</div>

			<div className="ceaw-topbar__actions">
				{ boot.safeMode && <span className="ceaw-badge ceaw-badge--warning">{ __( 'Safe mode', 'coderembassy-awac' ) }</span> }
				<button type="button" className="ceaw-icon-button ceaw-theme-toggle" onClick={ onToggleTheme } aria-label={ themeLabel } aria-pressed={ isDark } title={ themeLabel }>
					<ThemeIcon size={ 18 } aria-hidden="true" />
				</button>
				<div className="ceaw-user">
					{ boot.user?.avatarUrl ? <img className="ceaw-user__avatar" src={ boot.user.avatarUrl } alt="" /> : <span className="ceaw-user__initial" aria-hidden="true">{ initials( boot.user?.displayName ) }</span> }
					<span className="ceaw-user__name">{ boot.user?.displayName || __( 'Administrator', 'coderembassy-awac' ) }</span>
				</div>
			</div>
		</header>
	);
}
