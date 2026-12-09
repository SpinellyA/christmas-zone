import type { PartyClock } from '#lib/features/clock/partyClock.ts';
import { newId } from '#lib/shared/ids/newId.ts';
import type { Announcement, AnnouncementTag } from './announcement.ts';
import type { AnnouncementService } from './announcementService.ts';

const script: readonly { tag: AnnouncementTag; title: string; body: string; author: string }[] = [
	{
		tag: 'Breaking',
		title: 'Ugly Sweater Runway in 5 minutes',
		body: 'Line up in the hallway. Bring your worst knit.',
		author: 'sam'
	},
	{
		tag: 'Food',
		title: 'Second batch of cookies is out',
		body: 'Still warm. Dining table. Go.',
		author: 'drew'
	},
	{
		tag: 'Breaking',
		title: 'Candy Cane Hook starts NOW',
		body: 'Dining table, no hands allowed.',
		author: 'sam'
	},
	{
		tag: 'Game',
		title: 'Wrap Battle results are in',
		body: 'Check the leaderboard for the new standings.',
		author: 'sky'
	}
];

/**
 * The demo "Simulate new announcement" button. Posts the next canned message,
 * timestamped with the party clock, so pages and the TV can react to it.
 */
export class AnnouncementSimulator {
	readonly #announcements: AnnouncementService;
	readonly #clock: PartyClock;
	#nextIndex = 0;

	constructor(announcements: AnnouncementService, clock: PartyClock) {
		this.#announcements = announcements;
		this.#clock = clock;
	}

	async simulate(): Promise<Announcement> {
		const line = script[this.#nextIndex % script.length];
		this.#nextIndex++;
		const announcement: Announcement = {
			id: newId(),
			postedAt: this.#clock.now,
			tag: line.tag,
			isPinned: false,
			title: line.title,
			body: line.body,
			authorSlug: line.author
		};
		await this.#announcements.post(announcement);
		return announcement;
	}
}
