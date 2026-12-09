import { describe, expect, it } from 'vitest';
import { prerenderData } from './prerenderData.ts';
import { createPrerenderShell } from './prerenderShell.ts';

describe('what the public pages are prerendered from', () => {
	it('uses the demo data without an API address, building or not', () => {
		expect(prerenderData({ isBuilding: true, apiUrl: null, apiAnsweredAtBuild: false })).toBe(
			'mock'
		);
		expect(prerenderData({ isBuilding: false, apiUrl: null, apiAnsweredAtBuild: true })).toBe(
			'mock'
		);
	});

	it('uses the API when it answered the build', () => {
		expect(
			prerenderData({ isBuilding: true, apiUrl: 'https://api.example', apiAnsweredAtBuild: true })
		).toBe('api');
	});

	it('builds the neutral shell when the API was asleep or deploying', () => {
		expect(
			prerenderData({ isBuilding: true, apiUrl: 'https://api.example', apiAnsweredAtBuild: false })
		).toBe('shell');
	});

	it('always uses the API in the browser, whatever the build saw', () => {
		expect(
			prerenderData({ isBuilding: false, apiUrl: 'https://api.example', apiAnsweredAtBuild: false })
		).toBe('api');
	});
});

describe('the neutral shell', () => {
	it('has nobody on the guest list and no program, so no demo person reaches the HTML', async () => {
		const shell = createPrerenderShell();

		expect(await shell.participants.getAll()).toEqual([]);
		expect(await shell.participants.getBySlug('mika')).toBeNull();
		expect(await shell.events.getEvents()).toEqual([]);
	});

	it("keeps the party's fixed facts, the venue's name and the dress code", async () => {
		const shell = createPrerenderShell();

		expect((await shell.party.getDetails()).name).toBe('TheChristmasZone 2026');
		expect((await shell.venue.getBasics()).name).toBe('The TCZ House');
		expect(await shell.info.getDressCode()).toBe('Frost & Flannel.');
	});
});
