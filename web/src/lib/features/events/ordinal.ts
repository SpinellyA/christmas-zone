/** "1st", "2nd", "3rd", "4th". */
export function ordinalOf(place: number): string {
	switch (place) {
		case 1:
			return '1st';
		case 2:
			return '2nd';
		case 3:
			return '3rd';
		default:
			return `${place}th`;
	}
}
