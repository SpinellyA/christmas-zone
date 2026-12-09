import { daysBeforePartyNight, partyNightAt } from '#lib/features/party/partyNight.ts';
import { dateAndTime, ZONE_LABEL, type Instant } from '#lib/shared/time/partyTime.ts';
import type { ClockPreset, ClockPresetOption } from './clockPreset.ts';

function preset(id: ClockPreset, label: string, moment: Instant): ClockPresetOption {
	return {
		preset: id,
		label,
		description: `${dateAndTime(moment)} ${ZONE_LABEL}`,
		fakeNow: moment
	};
}

/** The demo time-travel options from VISION.md, so the Before / Live / After states can be seen today. */
export const clockPresets: readonly ClockPresetOption[] = [
	{
		preset: 'RealTime',
		label: 'Real time',
		description: 'The actual time right now',
		fakeNow: null
	},
	preset('PartyTomorrow', 'Party is tomorrow', daysBeforePartyNight(1, 19, 0)),
	preset('MidParty', 'Mid-party', partyNightAt(21, 55)),
	preset('AfterParty', 'After party', partyNightAt(3, 30))
];

export function findClockPreset(id: ClockPreset): ClockPresetOption {
	const option = clockPresets.find((candidate) => candidate.preset === id);
	if (!option) {
		throw new Error(`Unknown clock preset: ${id}`);
	}
	return option;
}
