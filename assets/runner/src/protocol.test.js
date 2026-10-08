import {
	createAdminPreviewMessage,
	createRunnerMessage,
	isTrustedAdminPreviewSession,
	isTrustedRunnerMessage,
} from './protocol';

describe( 'runner postMessage protocol', () => {
	it( 'accepts only the expected origin, frame, invitation, and message type', () => {
		const source = {};
		const expected = {
			origin: 'https://shop.example',
			source,
			invitationId: 'inv-1',
		};
		const data = createRunnerMessage( 'ready', {
			invitationId: 'inv-1',
			sessionId: 'session-1',
		} );

		expect(
			isTrustedRunnerMessage(
				{ origin: expected.origin, source, data },
				expected
			)
		).toBe( true );
		expect(
			isTrustedRunnerMessage(
				{ origin: 'https://evil.example', source, data },
				expected
			)
		).toBe( false );
		expect(
			isTrustedRunnerMessage(
				{ origin: expected.origin, source: {}, data },
				expected
			)
		).toBe( false );
		expect(
			isTrustedRunnerMessage(
				{
					origin: expected.origin,
					source,
					data: { ...data, invitationId: 'wrong' },
				},
				expected
			)
		).toBe( false );
		expect(
			isTrustedRunnerMessage(
				{
					origin: expected.origin,
					source,
					data: createRunnerMessage( 'unknown', {
						invitationId: 'inv-1',
					} ),
				},
				expected
			)
		).toBe( false );
	} );

	it( 'accepts only a same-origin admin preview session handoff', () => {
		const source = {};
		const invitationId = 'a'.repeat( 32 );
		const session = {
			session_id: 'b'.repeat( 32 ),
			credential: 'signed-runner-credential',
		};
		const expected = {
			origin: 'https://shop.example',
			source,
			invitationId,
		};
		const data = createAdminPreviewMessage( invitationId, session );

		expect(
			isTrustedAdminPreviewSession(
				{ origin: expected.origin, source, data },
				expected
			)
		).toBe( true );
		expect(
			isTrustedAdminPreviewSession(
				{ origin: 'https://evil.example', source, data },
				expected
			)
		).toBe( false );
		expect(
			isTrustedAdminPreviewSession(
				{
					origin: expected.origin,
					source,
					data: { ...data, invitationId: 'wrong' },
				},
				expected
			)
		).toBe( false );
	} );
} );
