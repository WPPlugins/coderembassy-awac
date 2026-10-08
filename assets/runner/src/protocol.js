export const RUNNER_MESSAGE_SOURCE = 'ceaw-runner';
export const ADMIN_PREVIEW_MESSAGE_SOURCE = 'ceaw-admin-preview';

export function createRunnerMessage( type, data = {} ) {
	return {
		source: RUNNER_MESSAGE_SOURCE,
		type,
		...data,
	};
}

export function createAdminPreviewMessage( invitationId, session ) {
	return {
		source: ADMIN_PREVIEW_MESSAGE_SOURCE,
		type: 'session',
		invitationId,
		sessionId: session.session_id,
		credential: session.credential,
	};
}

export function isTrustedAdminPreviewSession( event, expected ) {
	if (
		! event ||
		event.origin !== expected.origin ||
		event.source !== expected.source ||
		! event.data ||
		event.data.source !== ADMIN_PREVIEW_MESSAGE_SOURCE ||
		event.data.type !== 'session' ||
		event.data.invitationId !== expected.invitationId
	) {
		return false;
	}

	return (
		typeof event.data.sessionId === 'string' &&
		/^[a-f0-9]{32}$/.test( event.data.sessionId ) &&
		typeof event.data.credential === 'string' &&
		event.data.credential.length > 20
	);
}

export function isTrustedRunnerMessage( event, expected ) {
	if (
		! event ||
		event.origin !== expected.origin ||
		event.source !== expected.source ||
		! event.data ||
		event.data.source !== RUNNER_MESSAGE_SOURCE
	) {
		return false;
	}

	if ( ! [ 'ready', 'failed', 'closed' ].includes( event.data.type ) ) {
		return false;
	}

	return (
		! expected.invitationId ||
		event.data.invitationId === expected.invitationId
	);
}
