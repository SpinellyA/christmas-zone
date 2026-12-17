<!-- The activity pool: what friends would like to do at the party, most hearts first, and a form to add an idea. -->
<script lang="ts">
	import { toasts, viewerSession } from '#lib/app/appState.svelte.ts';
	import { activityIdeaService } from '#lib/app/services.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import {
		canRemoveIdea,
		hasHearted,
		type ActivityIdea,
		type NewActivityIdea
	} from '#lib/features/activities/activityIdea.ts';
	import ActivityIdeaForm from '#lib/features/activities/ActivityIdeaForm.svelte';
	import ActivityIdeaRow from '#lib/features/activities/ActivityIdeaRow.svelte';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	/** Null until the pool has been read, so "nothing yet" never flashes by. */
	let pool = $state.raw<readonly ActivityIdea[] | null>(null);

	const viewerSlug = $derived(viewerSession.viewer?.slug ?? null);

	async function load() {
		pool = await activityIdeaService.getPool();
	}

	$effect(() => {
		load();
		return activityIdeaService.onPoolChanged(load);
	});

	/** Runs a change. If it's refused, says why and reads the pool again, as it may have moved on. */
	async function change(action: (viewerSlug: string) => Promise<void>): Promise<boolean> {
		if (!viewerSlug) {
			return false;
		}
		try {
			await action(viewerSlug);
			return true;
		} catch (error) {
			toasts.show(problemMessageOf(error), 'warning');
			await load();
			return false;
		}
	}

	async function suggest(idea: NewActivityIdea): Promise<boolean> {
		const isSaved = await change((me) => activityIdeaService.suggest(idea, me));
		if (isSaved) {
			toasts.show(`Added “${idea.title.trim()}”.`, 'success');
		}
		return isSaved;
	}
</script>

<svelte:head>
	<title>Activity ideas · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<PageHeader signpost="Games, events, anything" title="Activity ideas">
		What should we do at the party? Add your ideas and heart the ones you'd join. The Host picks from here for the
		program.
	</PageHeader>

	{#if pool?.length === 0}
		<p class="empty-line">No ideas yet. Add the first one.</p>
	{:else if pool}
		<ol class="hairline-list" aria-label="Activity ideas, most hearts first">
			{#each pool as idea (idea.id)}
				{@const isHearted = hasHearted(idea, viewerSlug)}
				<ActivityIdeaRow
					{idea}
					suggestedBy={data.people.get(idea.suggestedBySlug)}
					{isHearted}
					canRemove={canRemoveIdea(idea, viewerSlug, viewerSession.isHost)}
					onToggleHeart={() => change((me) => activityIdeaService.setHeart(idea.id, !isHearted, me))}
					onRemove={() => change(() => activityIdeaService.remove(idea.id))}
				/>
			{/each}
		</ol>
	{/if}

	<section class="chapter chapter--split" aria-labelledby="add-idea">
		<h2 id="add-idea" class="chapter-title">Add an idea</h2>
		<ActivityIdeaForm onSuggest={suggest} />
	</section>
</div>
