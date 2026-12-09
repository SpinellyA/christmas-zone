export const ICE_AND_UTILITIES = 'Ice & Utilities';

/** The potluck table's categories, in menu order (the API's `PotluckCategories`). */
export const potluckCategories: readonly string[] = ['Mains', 'Sides', 'Desserts', 'Drinks', ICE_AND_UTILITIES];

export const PICK_A_CATEGORY = `Pick a category: ${potluckCategories.join(', ')}.`;

/** Where a category sits in the menu (unknown ones last). */
export function categoryOrderOf(category: string): number {
	const index = potluckCategories.indexOf(category);
	return index < 0 ? potluckCategories.length : index;
}
