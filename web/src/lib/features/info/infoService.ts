import type { FaqItem } from './faqItem.ts';
import type { InfoSection } from './infoSection.ts';

export interface InfoService {
	/** The Info page (signed-in friends). */
	getSections(): Promise<readonly InfoSection[]>;
	/** The FAQ (signed-in friends). */
	getFaq(): Promise<readonly FaqItem[]>;
	/** The dress code's headline ("Frost & Flannel."), which the public landing page shows. */
	getDressCode(): Promise<string | null>;
}
