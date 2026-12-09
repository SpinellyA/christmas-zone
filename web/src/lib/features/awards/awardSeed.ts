import type { Award } from './award.ts';

/** Superlatives from VISION.md. The winners are invented placeholders. */
export const awardSeed: readonly Award[] = [
	{
		name: 'Most Festive Sweater',
		description: 'Strutted the runway like it was Paris.',
		winnerSlug: 'bea'
	},
	{
		name: 'Iciest Poker Face',
		description: 'Nobody guessed a thing in Charades.',
		winnerSlug: 'sky'
	},
	{
		name: 'Warmest Heart',
		description: 'Made sure every single person had a plate and a seat.',
		winnerSlug: 'andi'
	},
	{
		name: 'Best Gift Wrapper',
		description: 'Newspaper comics, folded to perfection.',
		winnerSlug: 'toni'
	},
	{ name: 'Snowball MVP', description: 'Five throws, five in the bucket.', winnerSlug: 'sam' }
];
