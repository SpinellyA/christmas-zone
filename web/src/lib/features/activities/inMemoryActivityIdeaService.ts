import { EventSource } from '#lib/shared/events/eventSource.ts';
import { newId } from '#lib/shared/ids/newId.ts';
import type { NewActivityIdea } from './activityIdea.ts';
import { activityIdeaSeed } from './activityIdeaSeed.ts';
import type { ActivityIdeaService } from './activityIdeaService.ts';
import type { StoredActivityIdea } from './storedActivityIdea.ts';

/** The mock activity pool. Ideas stay in the order they were suggested; the pool is sorted when it's read. */
export class InMemoryActivityIdeaService implements ActivityIdeaService {
	#ideas: readonly StoredActivityIdea[] = activityIdeaSeed;
	readonly #poolChanged = new EventSource();

	async getPool(viewerSlug: string) {
		return this.#ideas
			.map((idea) => ({
				id: idea.id,
				title: idea.title,
				kind: idea.kind,
				details: idea.details,
				suggestedBySlug: idea.isAnonymous ? null : idea.authorSlug,
				hearts: idea.voterSlugs.length,
				isHearted: idea.voterSlugs.includes(viewerSlug),
				isMine: idea.authorSlug === viewerSlug
			}))
			.sort((a, b) => b.hearts - a.hearts);
	}

	async suggest(idea: NewActivityIdea, viewerSlug: string) {
		this.#change([
			...this.#ideas,
			{
				id: newId(),
				title: idea.title.trim(),
				kind: idea.kind,
				details: idea.details.trim(),
				isAnonymous: idea.isAnonymous,
				authorSlug: viewerSlug,
				voterSlugs: [viewerSlug]
			}
		]);
	}

	async setHeart(ideaId: string, isHearted: boolean, viewerSlug: string) {
		this.#change(
			this.#ideas.map((idea) => {
				if (idea.id !== ideaId) {
					return idea;
				}
				const others = idea.voterSlugs.filter((slug) => slug !== viewerSlug);
				return { ...idea, voterSlugs: isHearted ? [...others, viewerSlug] : others };
			})
		);
	}

	async remove(ideaId: string) {
		this.#change(this.#ideas.filter((idea) => idea.id !== ideaId));
	}

	onPoolChanged(listener: () => void) {
		return this.#poolChanged.listen(listener);
	}

	#change(ideas: readonly StoredActivityIdea[]) {
		this.#ideas = ideas;
		this.#poolChanged.raise();
	}
}
