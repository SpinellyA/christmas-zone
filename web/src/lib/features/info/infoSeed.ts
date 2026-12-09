import type { FaqItem } from './faqItem.ts';
import type { InfoSection } from './infoSection.ts';

export const DRESS_CODE_SECTION = 'Dress code';

export const infoSectionsSeed: readonly InfoSection[] = [
	{
		title: DRESS_CODE_SECTION,
		icon: 'shirt',
		headline: 'Frost & Flannel.',
		points: [
			'Wear wintery blues, whites, silver, or flannel.',
			"Ugly sweaters are very welcome (there's a runway).",
			"Comfortable shoes; there's a game where you walk the hallway."
		]
	},
	{
		title: 'What to bring',
		icon: 'shopping-bag',
		headline: null,
		points: [
			'Your wrapped Secret Santa gift (name tag only).',
			'Your potluck dish.',
			'A reusable cup with your name on it.',
			'Your phone, charged (for the site and photos).'
		]
	},
	{
		title: 'House rules',
		icon: 'house',
		headline: null,
		points: [
			'Shoes off at the door; slippers are provided.',
			'Coasters on the wooden table.',
			'The balcony closes at 11 PM.',
			'Be kind to the dog.',
			'Nobody drives home tired. Ask for a ride instead.'
		]
	},
	{
		title: 'How the night works',
		icon: 'sparkles',
		headline: null,
		points: [
			"Check the Program tab for what's on now and next.",
			'Points show up on the Leaderboard as games finish.',
			'Announcements appear on Home and on the TV.',
			'The Secret Santa exchange is at 10:50 PM.'
		]
	}
];

export const faqSeed: readonly FaqItem[] = [
	{
		question: 'What time should I arrive?',
		answer: 'Doors open at 7:00 PM. The welcome toast is at 7:30, so aim for before that.'
	},
	{
		question: 'Can I bring a plus-one?',
		answer: "This one is just the twelve of us. Ask Andi if something's come up."
	},
	{
		question: "What's the gift budget?",
		answer: '₱1,000 (placeholder). Spend less if you like; thoughtful beats expensive.'
	},
	{ question: 'I lost my link or code.', answer: "Message Andi; they'll send a fresh link or a new code." },
	{
		question: 'Do I have to play every game?',
		answer: 'No. Points only count for games you join. Cheering is mandatory, though.'
	},
	{
		question: 'How are points counted?',
		answer: '1st = 5, 2nd = 3, 3rd = 1. In team games every member gets the points.'
	},
	{
		question: "What if I'm running late?",
		answer: 'Post in the group chat. The Timekeeper will slot you into the next game.'
	},
	{
		question: 'Is there food for dietary needs?',
		answer: 'Add a note on your potluck dish. Drew will label everything on the table.'
	},
	{
		question: 'When does it end?',
		answer:
			"We'll see. Games wrap up with the midnight toast and group photo; after that it's open floor until we call it, 3 AM at the latest."
	}
];
