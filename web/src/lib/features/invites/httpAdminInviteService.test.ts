import { describe, expect, it } from 'vitest';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { ApiProblem } from '#lib/shared/http/apiProblem.ts';
import { fakeAnswer, fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { HttpAdminInviteService, type InviteSummaryDto } from './httpAdminInviteService.ts';
import { inviteFormErrorsFrom } from './inviteFormErrors.ts';

const BASE = 'http://localhost:5300';

const kaiDto: InviteSummaryDto = {
	slug: 'kai',
	tag: 'Kai',
	fullName: 'Kiosk Kai',
	photoUrl: '/api/participants/kai/photo?v=9f',
	status: 'Invited',
	invitedAt: '2026-12-06T02:00:00+00:00',
	joinedAt: null,
	isHost: false,
	linkPath: '/invite/k7m2x9',
	color: '#D65CFF'
};

function serviceWith(routes: Record<string, unknown>) {
	const fetch = fakeFetch(routes);
	return { fetch, service: new HttpAdminInviteService(new ApiClient(BASE, fetch)) };
}

const photo = new File([new Uint8Array([1, 2, 3])], 'kai.png', { type: 'image/png' });

describe('HttpAdminInviteService', () => {
	it('lists everyone with their status, link and times, photos on the API', async () => {
		const { service } = serviceWith({ '/api/admin/invites': [kaiDto] });

		const [kai] = await service.list();

		expect(kai).toEqual({
			...kaiDto,
			photoUrl: `${BASE}/api/participants/kai/photo?v=9f`,
			invitedAt: Date.UTC(2026, 11, 6, 2, 0),
			joinedAt: null,
			color: '#d65cff'
		});
	});

	it('sends a picked colour with the form, and leaves it out when none was picked', async () => {
		const { service, fetch } = serviceWith({ 'PUT /api/admin/invites/kai': kaiDto });

		await service.edit('kai', { tag: 'Kai', fullName: 'Kai Wave', photo: null, color: '#4c9bff' });
		await service.edit('kai', { tag: 'Kai', fullName: 'Kai Wave', photo: null, color: null });

		expect((fetch.requests[0].body as FormData).get('color')).toBe('#4c9bff');
		expect((fetch.requests[1].body as FormData).has('color')).toBe(false);
	});

	it('invites with a multipart form (tag, full name, photo) and gets the code back once', async () => {
		const { service, fetch } = serviceWith({
			'POST /api/admin/invites': fakeAnswer(201, {
				participant: { ...kaiDto, joinedAt: null },
				linkPath: '/invite/k7m2x9',
				code: '004213'
			})
		});

		const invite = await service.create({ tag: '  Kai  ', fullName: ' Kiosk Kai ', photo, color: null });

		const sent = fetch.requests[0];
		expect(sent.method).toBe('POST');
		expect(sent.body).toBeInstanceOf(FormData);
		const form = sent.body as FormData;
		expect(form.get('tag')).toBe('Kai');
		expect(form.get('fullName')).toBe('Kiosk Kai');
		expect((form.get('photo') as File).name).toBe('kai.png');
		// The browser sets the multipart Content-Type (with its boundary) itself.
		expect(sent.headers).not.toHaveProperty('Content-Type');
		expect(invite).toMatchObject({ linkPath: '/invite/k7m2x9', code: '004213', person: { slug: 'kai' } });
	});

	it('leaves the photo out when there is none, so an edit keeps the current one', async () => {
		const { service, fetch } = serviceWith({ 'PUT /api/admin/invites/kai': kaiDto });

		const kai = await service.edit('kai', { tag: 'Kai', fullName: 'Kai Wave', photo: null, color: null });

		expect((fetch.requests[0].body as FormData).has('photo')).toBe(false);
		expect(fetch.requests[0].method).toBe('PUT');
		expect(kai.slug).toBe('kai');
	});

	it('resets a code, reissues a link and takes back an invite', async () => {
		const { service, fetch } = serviceWith({
			'POST /api/admin/invites/kai/code': { slug: 'kai', code: '771204' },
			'POST /api/admin/invites/kai/link': { slug: 'kai', linkPath: '/invite/new' },
			'DELETE /api/admin/invites/kai': fakeAnswer(204)
		});

		expect(await service.resetCode('kai')).toEqual({ slug: 'kai', code: '771204' });
		expect(await service.reissueLink('kai')).toEqual({ slug: 'kai', linkPath: '/invite/new' });
		await service.remove('kai');

		expect(fetch.requests.map((r) => `${r.method} ${new URL(r.url).pathname}`)).toEqual([
			'POST /api/admin/invites/kai/code',
			'POST /api/admin/invites/kai/link',
			'DELETE /api/admin/invites/kai'
		]);
	});

	it("puts the server's 400 under the field it's about", async () => {
		const { service } = serviceWith({
			'POST /api/admin/invites': fakeAnswer(400, {
				statusCode: 400,
				message: 'One or more errors occurred!',
				errors: {
					photo: ["HEIC photos aren't supported yet. Save it as a JPEG (or take a screenshot) and try again."],
					FullName: ['Fill in their full name (up to 60 characters).']
				}
			})
		});

		const error = await service.create({ tag: 'Kai', fullName: 'x', photo, color: null }).catch((e: unknown) => e);

		expect(error).toBeInstanceOf(ApiProblem);
		expect(inviteFormErrorsFrom(error)).toEqual({
			photo: "HEIC photos aren't supported yet. Save it as a JPEG (or take a screenshot) and try again.",
			fullName: 'Fill in their full name (up to 60 characters).'
		});
	});

	it('a taken tag (409, under generalErrors) goes under the tag field', async () => {
		const { service } = serviceWith({
			'POST /api/admin/invites': fakeAnswer(409, {
				statusCode: 409,
				message: 'One or more errors occurred!',
				errors: { generalErrors: ['That tag is already taken. Pick another one.'] }
			})
		});

		const error = await service.create({ tag: 'Kai', fullName: 'Kai', photo: null, color: null }).catch((e) => e);

		expect(inviteFormErrorsFrom(error)).toEqual({
			tag: 'That tag is already taken. Pick another one.'
		});
	});

	it("taking back someone who joined is refused (409) with the server's reason", async () => {
		const { service } = serviceWith({
			'DELETE /api/admin/invites/mika': fakeAnswer(409, {
				errors: { generalErrors: ["They've already joined, so their invite can't be taken back."] }
			})
		});

		const error = await service.remove('mika').catch((e: unknown) => e);

		expect(error).toBeInstanceOf(ApiProblem);
		expect((error as ApiProblem).messages).toEqual([
			"They've already joined, so their invite can't be taken back."
		]);
	});
});
