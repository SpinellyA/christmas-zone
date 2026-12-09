/** Who plays against whom. The names match the API's `EventFormat`. */
export type EventFormat = 'Solo' | 'Pairs' | 'Teams' | 'Everyone';

export const eventFormats: readonly { value: EventFormat; label: string }[] = [
	{ value: 'Solo', label: 'Solo' },
	{ value: 'Pairs', label: 'Pairs' },
	{ value: 'Teams', label: 'Teams' },
	{ value: 'Everyone', label: 'Everyone together' }
];

export function eventFormatLabel(format: EventFormat): string {
	return eventFormats.find((option) => option.value === format)?.label ?? format;
}
