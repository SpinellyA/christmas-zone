import { blurredLocationOf } from '#lib/features/locations/locationBlur.ts';
import { DEMO_EXACT_PINS, DEMO_HOUSE_RESIDENTS } from '#lib/features/locations/demoLocationSeed.ts';
import type { PublicLocation } from '#lib/features/locations/publicLocation.ts';
import { at } from '#lib/shared/time/partyTime.ts';
import type { Participant } from './participant.ts';

/** Where the demo shows them: at the House, around their blurred pin, or nowhere yet. */
function placeOf(slug: string): { livesAtHouse: boolean; location: PublicLocation | null } {
	if (DEMO_HOUSE_RESIDENTS.includes(slug)) {
		return { livesAtHouse: true, location: null };
	}
	const pin = DEMO_EXACT_PINS[slug];
	return { livesAtHouse: false, location: pin ? blurredLocationOf(slug, pin.lat, pin.lng) : null };
}

function joined(slug: string, tag: string, fullName: string, joinedOnDay: number, color: string): Participant {
	return {
		slug,
		tag,
		fullName,
		photoUrl: null,
		status: 'Joined',
		joinedAt: at(2026, 12, joinedOnDay, 20, 0),
		color,
		...placeOf(slug)
	};
}

function invited(slug: string, tag: string, fullName: string, color: string): Participant {
	return { slug, tag, fullName, photoUrl: null, status: 'Invited', joinedAt: null, color, ...placeOf(slug) };
}

/**
 * The demo guest list (mock data only; the real one comes from the API and starts empty).
 * Twelve placeholder friends who are officially in, then two who are invited but haven't entered their code.
 * Nobody has a photo: real faces are never made up, so everyone shows as their default picture.
 * Each has a different colour from `glowPalette`, as the API would hand them out.
 * Locations come from `demoLocationSeed.ts`: most are placed (blurred), two live at the TCZ House, a few aren't placed.
 */
export const participantSeed: readonly Participant[] = [
	joined('andi', 'AndiNorth', 'Alpha Andi', 1, '#ff4d5e'),
	joined('bea', 'BeaGlow', 'Beta Bea', 1, '#2de3b5'),
	joined('dana', 'DanaTick', 'Demo Dana', 2, '#ffd23f'),
	joined('drew', 'DrewCrumb', 'Draft Drew', 2, '#a066ff'),
	joined('faye', 'FayeFlash', 'Filler Faye', 2, '#ff52c8'),
	joined('mika', 'MikaElf', 'Mock Mika', 3, '#33d6f0'),
	joined('pia', 'PiaAux', 'Proxy Pia', 3, '#ff7a33'),
	joined('sam', 'SamDice', 'Sample Sam', 3, '#4be36b'),
	joined('sky', 'SkyTally', 'Stub Sky', 4, '#4c9bff'),
	joined('tala', 'TalaCheer', 'Temp Tala', 4, '#ff9ebf'),
	joined('toni', 'ToniTinsel', 'Test Toni', 5, '#c8f53b'),
	joined('dex', 'DexYeti', 'Dummy Dex', 5, '#6f72ff'),
	invited('kai', 'KaiWave', 'Kiosk Kai', '#d65cff'),
	invited('lou', 'LouLoop', 'Loopback Lou', '#ff8a70')
];

/** The demo's personal invite links (`/invite/{token}`), by slug. */
export const demoInviteTokens: Readonly<Record<string, string>> = {
	andi: 'demo-andi',
	bea: 'demo-bea',
	dana: 'demo-dana',
	drew: 'demo-drew',
	faye: 'demo-faye',
	mika: 'demo-mika',
	pia: 'demo-pia',
	sam: 'demo-sam',
	sky: 'demo-sky',
	tala: 'demo-tala',
	toni: 'demo-toni',
	dex: 'demo-dex',
	kai: 'demo-kai',
	lou: 'demo-lou'
};

/** Who runs Admin in the demo. With the API, the Host is a hidden flag the session tells us about. */
export const DEMO_HOST_SLUG = 'andi';

/** Who the demo picker starts on. */
export const DEFAULT_VIEWER_SLUG = 'mika';
