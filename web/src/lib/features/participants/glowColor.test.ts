import { describe, expect, it } from 'vitest';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { ApiProblem } from '#lib/shared/http/apiProblem.ts';
import { fakeAnswer, fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import {
	BRIGHTENED_MESSAGE,
	contrastOnBlack,
	FALLBACK_GLOW_COLOR,
	glowColorOrFallback,
	isGlowHex,
	normalizeGlowColor,
	relativeLuminance
} from './glowColor.ts';
import type { GlowColorService } from './glowColorService.ts';
import { defaultGlowColor, glowPalette, swatchOf } from './glowPalette.ts';
import { GlowPicker } from './glowPicker.svelte.ts';
import { HttpGlowColorService } from './httpGlowColorService.ts';
import { InMemoryGlowColorService } from './inMemoryGlowColorService.ts';
import { InMemoryParticipantService } from './inMemoryParticipantService.ts';
import { participantSeed } from './participantSeed.ts';

describe('The glow colour maths (the same rules as the API)', () => {
	it('accepts only # and six hex digits', () => {
		expect(isGlowHex('#4c9bff')).toBe(true);
		expect(isGlowHex(' #4C9BFF ')).toBe(true);
		for (const wrong of ['#fff', '4c9bff', '#4c9bff00', '#12345g', 'blue', '']) {
			expect(isGlowHex(wrong)).toBe(false);
		}
	});

	it('works out WCAG luminance and contrast against black', () => {
		expect(relativeLuminance('#000000')).toBe(0);
		expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 6);
		expect(relativeLuminance('#0000ff')).toBeCloseTo(0.0722, 4);
		expect(contrastOnBlack('#ffffff')).toBeCloseTo(21, 6);
	});

	it('leaves a bright colour alone apart from lower case', () => {
		expect(normalizeGlowColor('#FF4D5E')).toEqual({ color: '#ff4d5e', wasBrightened: false });
	});

	it('lifts greys too dark to glow to the darkest grey that does', () => {
		for (const grey of ['#000000', '#101010', '#595959']) {
			expect(normalizeGlowColor(grey)).toEqual({ color: '#5a5a5a', wasBrightened: true });
		}
	});

	it('lifts a dark colour just past 3:1 and keeps it the same hue', () => {
		expect(normalizeGlowColor('#0000ff')).toEqual({ color: '#3131ff', wasBrightened: true });
		const navy = normalizeGlowColor('#000080');
		expect(navy.wasBrightened).toBe(true);
		expect(contrastOnBlack(navy.color)).toBeGreaterThanOrEqual(3);
		expect(contrastOnBlack(navy.color)).toBeLessThan(3.3);
	});

	it('refuses to normalise something that is not a colour', () => {
		expect(() => normalizeGlowColor('navy')).toThrow();
	});

	it('falls back to a neutral ring for a missing or broken colour', () => {
		expect(glowColorOrFallback('#33D6F0')).toBe('#33d6f0');
		expect(glowColorOrFallback('red; background: url(x)')).toBe(FALLBACK_GLOW_COLOR);
		expect(glowColorOrFallback(null)).toBe(FALLBACK_GLOW_COLOR);
	});
});

describe('The glow palette', () => {
	it('has sixteen different named colours that all glow on black untouched', () => {
		expect(new Set(glowPalette.map((swatch) => swatch.hex)).size).toBe(16);
		for (const swatch of glowPalette) {
			expect(normalizeGlowColor(swatch.hex)).toEqual({ color: swatch.hex, wasBrightened: false });
			expect(swatch.name.length).toBeGreaterThan(0);
		}
	});

	it('hands sixteen new people sixteen different colours, far apart on the wheel', () => {
		const given: string[] = [];
		for (let person = 0; person < 16; person++) {
			given.push(defaultGlowColor(`friend-${person}`, given));
		}

		expect(new Set(given).size).toBe(16);
		expect(given.slice(0, 4)).toEqual(['#ff4d5e', '#4be36b', '#a066ff', '#ff9ebf']);
	});

	it('picks by slug once every colour is taken, always the same way', () => {
		const everyColour = glowPalette.map((swatch) => swatch.hex);

		expect(defaultGlowColor('mika', everyColour)).toBe(defaultGlowColor('MIKA', everyColour));
		expect(everyColour).toContain(defaultGlowColor('mika', everyColour));
	});

	it('gives every demo person a different colour', () => {
		const colours = participantSeed.map((person) => person.color);

		expect(new Set(colours).size).toBe(participantSeed.length);
		expect(colours.every((colour) => swatchOf(colour) !== null)).toBe(true);
	});
});

describe('Saving your colour', () => {
	it('HTTP: PUT /api/my/profile/color with the colour, then the guest list reads again', async () => {
		const fetch = fakeFetch({
			'PUT /api/my/profile/color': { color: '#3131FF', wasBrightened: true }
		});
		let reloaded = 0;
		const service = new HttpGlowColorService(new ApiClient('http://localhost:5300', fetch), () => reloaded++);

		const saved = await service.setMyColor('mika', '#0000ff');

		expect(fetch.requests[0]).toMatchObject({ method: 'PUT', body: { color: '#0000ff' } });
		expect(saved).toEqual({ color: '#3131ff', wasBrightened: true });
		expect(reloaded).toBe(1);
	});

	it("HTTP: the API's refusal comes through as an ApiProblem", async () => {
		const fetch = fakeFetch({
			'PUT /api/my/profile/color': fakeAnswer(400, { errors: { color: ['A colour is # and six hex digits, like #4c9bff.'] } })
		});
		const service = new HttpGlowColorService(new ApiClient('http://localhost:5300', fetch));

		const error = await service.setMyColor('mika', '#zzzzzz').catch((e: unknown) => e);

		expect(error).toBeInstanceOf(ApiProblem);
		expect((error as ApiProblem).status).toBe(400);
	});

	it('mock data: saves in memory, brightened, and the guest list hears about it', async () => {
		const participants = new InMemoryParticipantService();
		const service = new InMemoryGlowColorService(participants);
		let changed = 0;
		participants.onChanged(() => changed++);

		const saved = await service.setMyColor('mika', '#101010');

		expect(saved).toEqual({ color: '#5a5a5a', wasBrightened: true });
		expect((await participants.getBySlug('mika'))?.color).toBe('#5a5a5a');
		expect(changed).toBe(1);
		await expect(service.setMyColor('mika', 'teal')).rejects.toBeInstanceOf(ApiProblem);
	});
});

describe('The "Your glow" picker', () => {
	const savingWith = (answer: (color: string) => Promise<{ color: string; wasBrightened: boolean }>) => {
		const calls: string[] = [];
		const service: GlowColorService = {
			setMyColor: (_slug, color) => {
				calls.push(color);
				return answer(color);
			}
		};
		return { calls, service };
	};

	it('a quick pick shows at once and is saved', async () => {
		const { calls, service } = savingWith(async (color) => ({ color, wasBrightened: false }));
		const picker = new GlowPicker('mika', '#33d6f0', service);

		const saving = picker.choose('#ff52c8');
		expect(picker.shown).toBe('#ff52c8');
		expect(picker.isSaving).toBe(true);
		await saving;

		expect(calls).toEqual(['#ff52c8']);
		expect(picker.isSaving).toBe(false);
		expect(picker.note).toBeNull();
	});

	it('a custom colour too dark to glow is previewed brightened and says so', async () => {
		const { service } = savingWith(async (color) => normalizeGlowColor(color));
		const picker = new GlowPicker('mika', '#33d6f0', service);

		picker.preview('#000000');
		expect(picker.shown).toBe('#5a5a5a');
		await picker.choose('#000000');

		expect(picker.shown).toBe('#5a5a5a');
		expect(picker.note).toBe(BRIGHTENED_MESSAGE);
		expect(picker.isProblem).toBe(false);
	});

	it('if saving fails, the colour goes back and the problem is said', async () => {
		const { service } = savingWith(async () => {
			throw new ApiProblem(403, ['Not yours to change.'], 'refused');
		});
		const picker = new GlowPicker('mika', '#33d6f0', service);

		await picker.choose('#ff4d5e');

		expect(picker.shown).toBe('#33d6f0');
		expect(picker.note).toBe('Not yours to change.');
		expect(picker.isProblem).toBe(true);
	});

	it('a network failure gets a plain message', async () => {
		const { service } = savingWith(async () => {
			throw new TypeError('Failed to fetch');
		});
		const picker = new GlowPicker('mika', '#33d6f0', service);

		await picker.choose('#ff4d5e');

		expect(picker.note).toMatch(/Couldn't save your colour/);
	});

	it('only the latest pick counts when answers come back out of order', async () => {
		let releaseFirst: () => void = () => {};
		const { service } = savingWith(
			(color) =>
				new Promise((resolve) => {
					if (color === '#ff4d5e') {
						releaseFirst = () => resolve({ color, wasBrightened: false });
					} else {
						resolve({ color, wasBrightened: false });
					}
				})
		);
		const picker = new GlowPicker('mika', '#33d6f0', service);

		const first = picker.choose('#ff4d5e');
		await picker.choose('#4be36b');
		releaseFirst();
		await first;

		expect(picker.shown).toBe('#4be36b');
	});

	it('ignores anything that is not a colour', async () => {
		const { calls, service } = savingWith(async (color) => ({ color, wasBrightened: false }));
		const picker = new GlowPicker('mika', '#33d6f0', service);

		picker.preview('nope');
		await picker.choose('nope');

		expect(picker.shown).toBe('#33d6f0');
		expect(calls).toEqual([]);
	});
});
