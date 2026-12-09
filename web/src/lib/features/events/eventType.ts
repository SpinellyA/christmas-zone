import type { IconName } from '#lib/components/icons/iconRegistry.ts';

/** What kind of block of the night an event is. The names match the API's `EventType`. */
export type EventType = 'Meal' | 'Game' | 'Tournament' | 'GiftExchange' | 'Toast' | 'FreeTime';

export interface EventTypeInfo {
	readonly type: EventType;
	/** The word for it on the site ("Gift exchange"). */
	readonly label: string;
	readonly icon: IconName;
}

/** Every type, in the order the Host's form offers them. */
export const eventTypes: readonly EventTypeInfo[] = [
	{ type: 'Meal', label: 'Meal', icon: 'utensils' },
	{ type: 'Game', label: 'Game', icon: 'dices' },
	{ type: 'Tournament', label: 'Tournament', icon: 'swords' },
	{ type: 'GiftExchange', label: 'Gift exchange', icon: 'gift' },
	{ type: 'Toast', label: 'Toast', icon: 'wine' },
	{ type: 'FreeTime', label: 'Free time', icon: 'door' }
];

export function eventTypeInfo(type: EventType): EventTypeInfo {
	return eventTypes.find((info) => info.type === type) ?? eventTypes[0];
}
