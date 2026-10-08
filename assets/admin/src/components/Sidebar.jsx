/**
 * Primary product navigation.
 */
import { __ } from '@wordpress/i18n';
import { X } from 'lucide-react';
import { getNavItems } from '../navigation';

export default function Sidebar( { route, theme, boot, mobileOpen, onDismiss, onNavigate } ) {
	const logo = theme === 'dark' ? boot.logoDark : boot.logoLight;

	return (
		<>
			{ mobileOpen && (
				<button
					type="button"
					className="ceaw-sidebar-overlay"
					onClick={ onDismiss }
					aria-label={ __( 'Close navigation', 'coderembassy-awac' ) }
					tabIndex="-1"
				/>
			) }
			<aside
				id="ceaw-mobile-navigation"
				className={ `ceaw-sidebar${ mobileOpen ? ' is-mobile-open' : '' }` }
				aria-label={ __( 'AWAC navigation panel', 'coderembassy-awac' ) }
			>
				<div className="ceaw-sidebar__header">
					{ logo ? (
						<img className="ceaw-sidebar__logo" src={ logo } alt={ __( 'CoderEmbassy', 'coderembassy-awac' ) } />
					) : (
						<strong className="ceaw-sidebar__brand">CoderEmbassy</strong>
					) }
					<span className="screen-reader-text">{ __( 'CoderEmbassy AWAC', 'coderembassy-awac' ) }</span>
					{ mobileOpen && (
						<button type="button" className="ceaw-icon-button ceaw-sidebar__close" onClick={ onDismiss } aria-label={ __( 'Close navigation', 'coderembassy-awac' ) }>
							<X size={ 20 } aria-hidden="true" />
						</button>
					) }
				</div>

				<nav className="ceaw-sidebar__nav" aria-label={ __( 'AWAC sections', 'coderembassy-awac' ) }>
					{ getNavItems().map( ( item ) => {
						const Icon = item.icon;
						const active = item.id === route;

						return (
							<a key={ item.id } href={ `#/${ item.id }` } className={ `ceaw-nav-item${ active ? ' is-active' : '' }` } aria-current={ active ? 'page' : undefined } onClick={ onNavigate }>
								<Icon size={ 18 } aria-hidden="true" />
								<span>{ item.label() }</span>
							</a>
						);
					} ) }
				</nav>

				<div className="ceaw-sidebar__footer">
					<span>{ __( 'CoderEmbassy AWAC', 'coderembassy-awac' ) }</span>
					<span>{ __( 'Version', 'coderembassy-awac' ) } { boot.version || '0.2.0' }</span>
				</div>
			</aside>
		</>
	);
}
