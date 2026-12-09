import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LeaderboardEntry } from '#lib/features/leaderboard/leaderboardEntry.ts';
import type { Participant } from '#lib/features/participants/participant.ts';
import { participantSeed } from '#lib/features/participants/participantSeed.ts';
import { HOUSE_SLOT, houseSpecs } from './citySpecs.ts';
import { CityFocusDirector, type FocusCamera } from './cityFocusDirector.ts';
import { focusTargetFor, HOUSE_KEY, type CityTarget } from './cityTarget.ts';
import { CREW_LOT_COUNT, CREW_PHOTO_SPOTS } from './crewQuarter.ts';
import { crewTowersFor, houseResidentsOf } from './crewTowers.ts';
import { FLY_IN, flyInCameraFor, orbitBearing } from './flyInCamera.ts';
import { FlyInMachine } from './flyInMachine.ts';
import { focusCardFor, placeLineOf } from './focusCard.ts';
import { PHOTO_CROPS, spotOnCrop } from './photoFrame.ts';
import { photoPinFor } from './photoPin.ts';
import { PHOTO_CONTROL_POINTS, photoSpotOf } from './photoProjection.ts';
import { photoZoomFor } from './photoZoom.ts';
import { isTap } from './screenPicking.ts';

function person(slug: string, extra: Partial<Participant> = {}): Participant {
	return {
		slug,
		tag: slug.toUpperCase(),
		fullName: `Full ${slug}`,
		photoUrl: null,
		status: 'Joined',
		joinedAt: 1,
		color: '#4c9bff',
		livesAtHouse: false,
		location: null,
		...extra
	};
}

const banilad = { lat: 10.345, lng: 123.913, area: 'Banilad' };

describe('where friends stand in the city', () => {
	it('puts a placed friend at their public (blurred) location', () => {
		const [tower] = crewTowersFor([person('mika', { location: banilad })], null, CREW_LOT_COUNT);

		expect(tower.site).toEqual({ kind: 'located', at: { lat: 10.345, lng: 123.913 } });
	});

	it('gives House residents no tower: the House is their light, with their colours around it', () => {
		const people = [person('andi', { livesAtHouse: true, color: '#ff4d5e' }), person('mika', { location: banilad })];

		expect(crewTowersFor(people, null, CREW_LOT_COUNT).map((tower) => tower.slug)).toEqual(['mika']);
		expect(houseResidentsOf(people).map((resident) => resident.slug)).toEqual(['andi']);
		const { glows } = houseSpecs({ x: 0, y: 0 }, () => 100, ['#ff4d5e', '#2de3b5']);
		const residents = glows.filter((glow) => glow.kind === 0);
		expect(residents).toHaveLength(2);
		expect(residents.every((glow) => glow.slot === HOUSE_SLOT && glow.z > 100)).toBe(true);
		expect(residents[0].color).toEqual([1, 0x4d / 255, 0x5e / 255]);
	});

	it('keeps an automatic district spot for anyone not placed yet', () => {
		const [tower] = crewTowersFor([person('dex')], null, CREW_LOT_COUNT);

		expect(tower.site.kind).toBe('lot');
		expect(photoPinFor(tower).spot).toEqual(CREW_PHOTO_SPOTS[tower.site.kind === 'lot' ? tower.site.lot : -1]);
	});

	it('treats invited people the same way, as scaffolds', () => {
		const towers = crewTowersFor(
			[person('kai', { status: 'Invited', location: banilad }), person('lou', { status: 'Invited' })],
			null,
			CREW_LOT_COUNT
		);

		expect(towers.map((tower) => [tower.site.kind, tower.style.look])).toEqual([
			['located', 'scaffold'],
			['lot', 'scaffold']
		]);
	});

	it('gives every tower its own slot, so a highlight never lifts two', () => {
		const towers = crewTowersFor(participantSeed, null, CREW_LOT_COUNT);
		const slots = towers.map((tower) => tower.slot);

		expect(new Set(slots).size).toBe(slots.length);
		expect(towers.filter((tower) => tower.site.kind === 'located').every((tower) => tower.slot >= CREW_LOT_COUNT)).toBe(true);
	});

	it('runs the demo with most people placed, two at the House and a few on automatic spots', () => {
		const towers = crewTowersFor(participantSeed, null, CREW_LOT_COUNT);

		expect(houseResidentsOf(participantSeed)).toHaveLength(2);
		expect(towers.filter((tower) => tower.site.kind === 'located').length).toBeGreaterThanOrEqual(8);
		expect(towers.some((tower) => tower.site.kind === 'lot')).toBe(true);
		expect(participantSeed.every((someone) => !(someone.livesAtHouse && someone.location))).toBe(true);
	});
});

describe('the photo projection', () => {
	it('lands every landmark it was fitted to within 4% of the frame', () => {
		const errors = PHOTO_CONTROL_POINTS.map((point) => {
			const spot = photoSpotOf(point.at, point.height);
			return Math.hypot(spot.u - point.spot.u, spot.v - point.spot.v);
		});
		const rms = Math.sqrt(errors.reduce((sum, error) => sum + error * error, 0) / errors.length);

		expect(Math.max(...errors)).toBeLessThan(0.04);
		expect(rms).toBeLessThan(0.03);
	});

	it('reads left to right as east to south, and nearer places lower in the frame', () => {
		const mactan = photoSpotOf({ lat: 10.3075, lng: 123.979 });
		const itPark = photoSpotOf({ lat: 10.33, lng: 123.9058 });
		const fuente = photoSpotOf({ lat: 10.3105, lng: 123.8925 });
		const lahug = photoSpotOf({ lat: 10.333, lng: 123.896 });

		expect(mactan.u).toBeLessThan(itPark.u);
		expect(itPark.u).toBeLessThan(fuente.u);
		expect(lahug.v).toBeGreaterThan(mactan.v);
	});

	it('holds pins inside each crop and the city band, even for places off the side of the view', () => {
		for (const at of [
			{ lat: 10.245, lng: 123.849 },
			{ lat: 10.37, lng: 123.915 },
			{ lat: 10.372, lng: 123.879 }
		]) {
			for (const crop of [PHOTO_CROPS.wide, PHOTO_CROPS.phone]) {
				const spot = spotOnCrop(photoSpotOf(at), crop);
				expect(spot.u).toBeGreaterThanOrEqual(0.04);
				expect(spot.u).toBeLessThanOrEqual(0.96);
				expect(spot.v).toBeGreaterThanOrEqual(0.04);
				expect(spot.v).toBeLessThanOrEqual(0.96);
			}
		}
	});
});

describe('what a tap flies to', () => {
	const people = [person('andi', { livesAtHouse: true }), person('mika')];

	it('flies to the House for the House and for anyone who lives there', () => {
		expect(focusTargetFor(HOUSE_KEY, people)).toEqual({ kind: 'house' });
		expect(focusTargetFor('andi', people)).toEqual({ kind: 'house' });
	});

	it('flies to a friend, and nowhere for empty city or an unknown slug', () => {
		expect(focusTargetFor('mika', people)).toEqual({ kind: 'person', slug: 'mika' });
		expect(focusTargetFor(null, people)).toBeNull();
		expect(focusTargetFor('nobody', people)).toBeNull();
	});

	it('keeps the tap rule: under 6px and the same target, or it is a drag', () => {
		expect(isTap({ x: 10, y: 10 }, { x: 15, y: 14 }, 'mika', 'mika')).toBe(true);
		expect(isTap({ x: 10, y: 10 }, { x: 16, y: 10 }, 'mika', 'mika')).toBe(false);
		expect(isTap({ x: 10, y: 10 }, { x: 11, y: 10 }, 'mika', HOUSE_KEY)).toBe(false);
	});
});

describe('the fly-in', () => {
	const mika: CityTarget = { kind: 'person', slug: 'mika' };
	const house: CityTarget = { kind: 'house' };

	it('goes idle → flying → orbiting → closing → idle', () => {
		const machine = new FlyInMachine(false);

		expect(machine.open(mika)).toEqual({ kind: 'fly', target: mika, animate: true });
		expect(machine.phase).toBe('flying');
		expect(machine.arrived()).toEqual({ kind: 'start-orbit' });
		expect(machine.phase).toBe('orbiting');
		expect(machine.close()).toEqual({ kind: 'return', animate: true });
		expect(machine.phase).toBe('closing');
		expect(machine.target).toBeNull();
		machine.closed();
		expect(machine.phase).toBe('idle');
	});

	it('pauses the orbit while the visitor interacts, then circles again', () => {
		const machine = new FlyInMachine(false);
		machine.open(house);
		machine.arrived();

		expect(machine.interact()).toEqual({ kind: 'stop-orbit' });
		expect(machine.phase).toBe('holding');
		expect(machine.resume()).toEqual({ kind: 'start-orbit' });
	});

	it('jumps instead of flying and never orbits with reduced motion', () => {
		const machine = new FlyInMachine(true);

		expect(machine.open(mika)).toEqual({ kind: 'fly', target: mika, animate: false });
		expect(machine.arrived()).toEqual({ kind: 'none' });
		expect(machine.phase).toBe('holding');
		expect(machine.resume()).toEqual({ kind: 'none' });
		expect(machine.close()).toEqual({ kind: 'return', animate: false });
		expect(machine.phase).toBe('idle');
	});

	it('flies straight on to someone else mid-flight, and ignores a repeat tap', () => {
		const machine = new FlyInMachine(false);
		machine.open(mika);

		expect(machine.open(mika)).toEqual({ kind: 'none' });
		expect(machine.open(house)).toEqual({ kind: 'fly', target: house, animate: true });
		expect(machine.target).toEqual(house);
	});

	it('comes in close and tipped down, and circles at a slow 6–10° a second', () => {
		const camera = flyInCameraFor({ lng: 123.9, lat: 10.33 }, 152);

		expect(camera).toMatchObject({ center: [123.9, 10.33], zoom: FLY_IN.zoom, pitch: FLY_IN.pitch });
		expect(FLY_IN.orbitDegreesPerSecond).toBeGreaterThanOrEqual(6);
		expect(FLY_IN.orbitDegreesPerSecond).toBeLessThanOrEqual(10);
		expect(orbitBearing(100, 2.5)).toBeCloseTo(100 + 2.5 * FLY_IN.orbitDegreesPerSecond);
	});
});

describe('the fly-in director', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	function fakeCamera() {
		const calls: string[] = [];
		const camera: FocusCamera = {
			flyTo: async (target, animate) => void calls.push(`fly ${target.kind} ${animate}`),
			flyHome: async (animate) => void calls.push(`home ${animate}`),
			startOrbit: () => void calls.push('orbit'),
			stopOrbit: () => void calls.push('stop')
		};
		return { camera, calls };
	}

	it('flies in, starts circling on arrival, and an Esc (close) flies home', async () => {
		const { camera, calls } = fakeCamera();
		const phases: string[] = [];
		const director = new CityFocusDirector(false, (phase) => phases.push(phase));

		director.open({ kind: 'house' }, camera);
		await vi.runAllTimersAsync();
		director.close();
		await vi.runAllTimersAsync();

		expect(calls).toEqual(['stop', 'fly house true', 'orbit', 'stop', 'home true']);
		expect(phases).toEqual(['flying', 'orbiting', 'closing', 'idle']);
	});

	it('waits out a touch, then circles again', async () => {
		const { camera, calls } = fakeCamera();
		const director = new CityFocusDirector(false, () => {});
		director.open({ kind: 'person', slug: 'mika' }, camera);
		await vi.runAllTimersAsync();
		calls.length = 0;

		director.interact();
		expect(director.phase).toBe('holding');
		await vi.advanceTimersByTimeAsync(FLY_IN.resumeAfterMs);

		expect(calls).toEqual(['stop', 'orbit']);
		expect(director.phase).toBe('orbiting');
	});

	it('flies again on the map when it takes over from the photo under an open card', async () => {
		const photo = fakeCamera();
		const map = fakeCamera();
		const director = new CityFocusDirector(false, () => {});
		director.open({ kind: 'person', slug: 'mika' }, photo.camera);
		await vi.runAllTimersAsync();

		director.open({ kind: 'person', slug: 'mika' }, map.camera);
		await vi.runAllTimersAsync();

		expect(map.calls).toContain('fly person true');
		expect(director.phase).toBe('orbiting');
	});
});

describe('the photo zoom', () => {
	it('brings the pin to the open part of the view, and never past the picture edge', () => {
		const frame = { left: -100, top: -50, width: 1200, height: 560 };
		const stage = { width: 1000, height: 460 };
		const middle = photoZoomFor({ pin: { x: 500, y: 230 }, frame, stage, focus: { x: 314, y: 240 }, scale: 2 });
		const corner = photoZoomFor({ pin: { x: 1090, y: 500 }, frame, stage, focus: { x: 314, y: 240 }, scale: 2 });

		expect(middle).toEqual({ x: 314 - 1000, y: 240 - 460, scale: 2 });
		expect(corner.x + 2 * (frame.left + frame.width)).toBeGreaterThanOrEqual(stage.width);
		expect(corner.y + 2 * (frame.top + frame.height)).toBeGreaterThanOrEqual(stage.height);
	});
});

describe('the fly-in card', () => {
	const people = [
		person('andi', { livesAtHouse: true, tag: 'AndiNorth' }),
		person('bea', { livesAtHouse: true, tag: 'BeaGlow' }),
		person('mika', { location: banilad, tag: 'MikaElf' }),
		person('kai', { status: 'Invited', joinedAt: null }),
		person('dex')
	];
	const leaderboard = [
		{ participant: people[2], rank: 3, points: 12, gamesWon: 1 },
		{ participant: people[0], rank: 1, points: 1, gamesWon: 0 }
	] as LeaderboardEntry[];

	it("shows a friend's place blurred, their standing and their player card", () => {
		const card = focusCardFor({ kind: 'person', slug: 'mika' }, people, 'mika', leaderboard, 'Busay, doors 7:00 PM');

		expect(card).toMatchObject({
			kind: 'person',
			placeLine: 'around Banilad',
			standing: '12 points · 3rd',
			href: '/participants/mika',
			isYours: true
		});
	});

	it('leaves points out where the leaderboard is private, and has no card link for the invited', () => {
		expect(focusCardFor({ kind: 'person', slug: 'mika' }, people, null, null, '')).toMatchObject({ standing: null });
		expect(focusCardFor({ kind: 'person', slug: 'kai' }, people, null, leaderboard, '')).toMatchObject({
			isIn: false,
			href: null,
			standing: null
		});
	});

	it('lists the House residents, each with a way to their player card', () => {
		const card = focusCardFor({ kind: 'house' }, people, null, leaderboard, 'Busay, doors 7:00 PM');

		expect(card?.kind).toBe('house');
		if (card?.kind === 'house') {
			expect(card.detail).toBe('Busay, doors 7:00 PM');
			expect(card.residents.map((resident) => [resident.person.tag, resident.href, resident.standing])).toEqual([
				['AndiNorth', '/participants/andi', '1 point · 1st'],
				['BeaGlow', '/participants/bea', 'No points yet']
			]);
		}
	});

	it('says where someone is in plain words', () => {
		expect(placeLineOf(people[0])).toBe('at the TCZ House');
		expect(placeLineOf(people[2])).toBe('around Banilad');
		expect(placeLineOf(people[4])).toBe('somewhere in the city');
	});
});
