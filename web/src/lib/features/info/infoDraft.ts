import type { FaqItem } from './faqItem.ts';
import type { InfoSection } from './infoSection.ts';

/** A topic while the Host types it: the points are one text box, one point per line. */
export interface InfoSectionDraft {
	title: string;
	headline: string;
	points: string;
}

export interface FaqDraft {
	question: string;
	answer: string;
}

export interface InfoDraft {
	sections: InfoSectionDraft[];
	faq: FaqDraft[];
}

export function draftOfInfo(sections: readonly InfoSection[], faq: readonly FaqItem[]): InfoDraft {
	return {
		sections: sections.map((section) => ({
			title: section.title,
			headline: section.headline ?? '',
			points: section.points.join('\n')
		})),
		faq: faq.map(({ question, answer }) => ({ question, answer }))
	};
}

/** What gets saved: tidy text, no blank lines, and no topic or question left completely empty. */
export function infoFrom(draft: InfoDraft): { sections: InfoSection[]; faq: FaqItem[] } {
	const sections = draft.sections
		.map((section) => ({
			title: section.title.trim(),
			headline: section.headline.trim() || null,
			points: section.points
				.split('\n')
				.map((point) => point.trim())
				.filter(Boolean)
		}))
		.filter((section) => section.title || section.headline || section.points.length > 0);
	const faq = draft.faq
		.map((item) => ({ question: item.question.trim(), answer: item.answer.trim() }))
		.filter((item) => item.question || item.answer);
	return { sections, faq };
}

/** Why the draft can't be saved yet, or null. */
export function infoProblem(draft: InfoDraft): string | null {
	const { sections, faq } = infoFrom(draft);
	if (sections.some((section) => !section.title)) {
		return 'Every topic needs a title.';
	}
	if (faq.some((item) => !item.question || !item.answer)) {
		return 'Every question needs an answer, and every answer a question.';
	}
	return null;
}
