import type { Award } from './award.ts';

export interface AwardService {
	getAwards(): Promise<readonly Award[]>;
}
