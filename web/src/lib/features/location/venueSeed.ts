import type { Venue } from './venue.ts';

/** The real venue name and area. Arrival, parking and commute details are still placeholders. */
export const venueSeed: Venue = {
	name: 'The TCZ House',
	address: 'Plaza Housing, Busay, Cebu City',
	hostContact: 'Message Andi in the group chat',
	arrival:
		"Look for the house with the fairy lights. Ring the bell; don't knock, the dog will answer.",
	parking: 'A few slots in front of the house (first come). Placeholder: confirm with the host.',
	rideHailing:
		"Set the drop-off pin to Plaza Housing, Busay and tell the guard you're at the TCZ party.",
	commute: 'Placeholder: the host will post the best route up to Busay in the group chat.',
	goingHome:
		'Group ride-share calls at 12:30 AM and whenever we wrap up (3 AM at the latest). Nobody heads home alone.',
	needARide: 'Post in the group chat; the Host will match drivers.'
};
