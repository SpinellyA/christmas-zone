import { DAY, HOUR, MINUTE } from './duration.ts';
import { dateAndTime, type Instant } from './partyTime.ts';

/** "just now", "5 min ago", "3 h ago", "2 days ago", or a date when it's older (or in the future). */
export function describeRelative(moment: Instant, now: Instant): string {
	const elapsed = now - moment;
	if (elapsed < 0 || elapsed >= 7 * DAY) {
		return dateAndTime(moment);
	}
	if (elapsed < MINUTE) {
		return 'just now';
	}
	if (elapsed < HOUR) {
		return `${Math.floor(elapsed / MINUTE)} min ago`;
	}
	if (elapsed < DAY) {
		return `${Math.floor(elapsed / HOUR)} h ago`;
	}
	const days = Math.floor(elapsed / DAY);
	return days === 1 ? 'yesterday' : `${days} days ago`;
}
