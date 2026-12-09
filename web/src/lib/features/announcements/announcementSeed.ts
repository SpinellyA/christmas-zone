import { partyNightAt } from '#lib/features/party/partyNight.ts';
import { newId } from '#lib/shared/ids/newId.ts';
import { at, shortDate } from '#lib/shared/time/partyTime.ts';
import type { Announcement } from './announcement.ts';

export function createAnnouncementSeed(): Announcement[] {
	return [
		{
			id: newId(),
			postedAt: at(2026, 11, 25, 10, 0),
			tag: 'Info',
			isPinned: true,
			title: `Save the date: ${shortDate(partyNightAt(19, 0))}`,
			body: 'TheChristmasZone 2026 is on! 7 PM at the TCZ House. Clear your schedule.',
			authorSlug: 'andi'
		},
		{
			id: newId(),
			postedAt: at(2026, 12, 1, 20, 0),
			tag: 'Santa',
			isPinned: false,
			title: 'Names are drawn',
			body: 'Your Secret Santa match is waiting in the Santa tab. Keep it secret!',
			authorSlug: 'mika'
		},
		{
			id: newId(),
			postedAt: at(2026, 12, 5, 18, 0),
			tag: 'Food',
			isPinned: false,
			title: 'Potluck slots are open',
			body: 'We need desserts and ice. Lots of ice.',
			authorSlug: 'drew'
		},
		{
			id: newId(),
			postedAt: at(2026, 12, 9, 23, 59),
			tag: 'Santa',
			isPinned: false,
			title: 'Wishlists are locked',
			body: 'No more edits. Happy shopping.',
			authorSlug: 'mika'
		},
		{
			id: newId(),
			postedAt: partyNightAt(20, 52),
			tag: 'Game',
			isPinned: false,
			title: 'Team Icicle takes Charades',
			body: 'Clean sweep in round 3. Leaderboard updated.',
			authorSlug: 'sky'
		},
		{
			id: newId(),
			postedAt: partyNightAt(21, 50),
			tag: 'Breaking',
			isPinned: false,
			title: 'Wrap Battle starts NOW',
			body: 'Grab a partner and head to the living room.',
			authorSlug: 'sam'
		}
	];
}
