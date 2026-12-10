import { describe, expect, it } from 'vitest';
import { draftOfInfo, infoFrom, infoProblem } from './infoDraft.ts';

describe('The Info page draft', () => {
	it('round-trips what was saved', () => {
		const sections = [
			{ title: 'Dress code', headline: 'Wear red.', points: ['Or green', 'Or both'] }
		];
		const faq = [{ question: 'When?', answer: 'Seven.' }];

		expect(infoFrom(draftOfInfo(sections, faq))).toEqual({ sections, faq });
	});

	it('drops blank lines, blank topics and blank questions', () => {
		const draft = {
			sections: [
				{ title: ' Bring ', headline: ' ', points: 'A gift\n\n  A cup  \n' },
				{ title: '', headline: '', points: '' }
			],
			faq: [{ question: '', answer: ' ' }]
		};

		expect(infoFrom(draft)).toEqual({
			sections: [{ title: 'Bring', headline: null, points: ['A gift', 'A cup'] }],
			faq: []
		});
		expect(infoProblem(draft)).toBeNull();
	});

	it('needs a title for each topic and both halves of a question', () => {
		expect(infoProblem({ sections: [{ title: '', headline: '', points: 'Hi' }], faq: [] })).toBe(
			'Every topic needs a title.'
		);
		expect(infoProblem({ sections: [], faq: [{ question: 'When?', answer: '' }] })).toContain(
			'answer'
		);
	});
});
