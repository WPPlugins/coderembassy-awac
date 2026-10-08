/**
 * Product navigation and entitlement-aware hash routing.
 */
import { __ } from '@wordpress/i18n';
import {
	BarChart3,
	CircleHelp,
	ClipboardCheck,
	FileText,
	LayoutDashboard,
	ListChecks,
	Puzzle,
	ScanLine,
	Settings,
} from 'lucide-react';

export const DEFAULT_ROUTE = 'dashboard';

export const NAV_ITEMS = [
	{
		id: 'dashboard',
		label: () => __( 'Dashboard', 'coderembassy-awac' ),
		icon: LayoutDashboard,
	},
	{
		id: 'audit',
		label: () => __( 'Audit', 'coderembassy-awac' ),
		icon: ScanLine,
	},
	{
		id: 'issues',
		label: () => __( 'Issues', 'coderembassy-awac' ),
		icon: ListChecks,
	},
	{
		id: 'manual-checks',
		label: () => __( 'Manual Checks', 'coderembassy-awac' ),
		icon: ClipboardCheck,
	},
	{
		id: 'statement',
		label: () => __( 'Statement', 'coderembassy-awac' ),
		icon: FileText,
	},
	{
		id: 'reports',
		label: () => __( 'Reports', 'coderembassy-awac' ),
		icon: BarChart3,
	},
	{
		id: 'settings',
		label: () => __( 'Settings', 'coderembassy-awac' ),
		icon: Settings,
	},
	{
		id: 'help',
		label: () => __( 'Help', 'coderembassy-awac' ),
		icon: CircleHelp,
	},
];

const extensionEntries = () =>
	Array.isArray( window.ceawAdminExtensions )
		? window.ceawAdminExtensions.filter(
				( item ) =>
					item &&
					typeof item.id === 'string' &&
					typeof item.label === 'string' &&
					typeof item.component === 'function'
		  )
		: [];

const dashboardBadges = () =>
	Array.isArray( window.ceawAdminDashboardBadges )
		? window.ceawAdminDashboardBadges.filter(
				( item ) =>
					item &&
					typeof item.id === 'string' &&
					typeof item.label === 'string' &&
					( typeof item.version === 'undefined' ||
						typeof item.version === 'string' )
		  )
		: [];

export function getNavItems() {
	const items = [ ...NAV_ITEMS ];
	for ( const extension of extensionEntries() ) {
		if ( items.some( ( item ) => item.id === extension.id ) ) {
			continue;
		}
		const item = {
			id: extension.id,
			label: () => extension.label,
			icon:
				typeof extension.icon === 'function' ||
				( extension.icon && typeof extension.icon === 'object' )
					? extension.icon
					: Puzzle,
		};
		const afterIndex = items.findIndex(
			( candidate ) => candidate.id === extension.after
		);
		items.splice(
			afterIndex >= 0 ? afterIndex + 1 : items.length,
			0,
			item
		);
	}
	return items;
}

export function getAdminExtension( route ) {
	return extensionEntries().find( ( item ) => item.id === route ) || null;
}

export function getDashboardBadges() {
	return dashboardBadges();
}

export function readRoute() {
	const requested = window.location.hash
		.replace( /^#\/?/, '' )
		.split( '?' )[ 0 ];

	return getNavItems().some( ( item ) => item.id === requested )
		? requested
		: DEFAULT_ROUTE;
}

export function getNavItem( route ) {
	return (
		getNavItems().find( ( item ) => item.id === route ) || NAV_ITEMS[ 0 ]
	);
}
