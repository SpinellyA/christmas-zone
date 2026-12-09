import type { AwardService } from './awardService.ts';
import { awardSeed } from './awardSeed.ts';

export class InMemoryAwardService implements AwardService {
	async getAwards() {
		return awardSeed;
	}
}
