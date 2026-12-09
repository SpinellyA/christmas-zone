import { newId } from '#lib/shared/ids/newId.ts';
import { ICE_AND_UTILITIES } from './potluckCategories.ts';
import type { PotluckSeat } from './potluckSeat.ts';

function seat(
	category: string,
	label: string,
	price: number,
	openedBySlug: string,
	claimedBySlug: string | null = null,
	waived = false
): PotluckSeat {
	return { id: newId(), category, label, price, openedBySlug, claimedBySlug, waived };
}

/**
 * The mock table (the real one starts empty and friends open seats): ten seats with prices, six claimed, two of
 * those waived ("I've got this one"), so The Tab has something to split.
 */
export function createPotluckSeed(): PotluckSeat[] {
	return [
		seat('Mains', 'Lechon belly', 2800, 'andi', 'bea'),
		seat('Mains', 'Pancit canton, party tray', 650, 'drew'),
		seat('Sides', 'Lumpia, 50 pieces', 900, 'mika', 'mika'),
		seat('Sides', 'Garlic rice', 300, 'andi'),
		seat('Desserts', 'Leche flan', 600, 'drew', 'drew', true),
		seat('Desserts', 'Mango float', 800, 'tala'),
		seat('Drinks', 'Soft drinks, 6 big bottles', 720, 'sam', 'sam'),
		seat('Drinks', 'Hot chocolate bar', 500, 'bea', 'bea', true),
		seat(ICE_AND_UTILITIES, 'Ice, 4 bags', 400, 'dex', 'dex'),
		seat(ICE_AND_UTILITIES, 'Plates, cups and cutlery', 350, 'andi')
	];
}
