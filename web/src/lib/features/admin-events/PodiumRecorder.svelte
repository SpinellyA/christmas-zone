<!--
	Host: record a Podium event's 1st, 2nd and 3rd (a person, a pair or a team, by the event's format). It opens on
	what's already saved; saving again replaces it, and "Clear the result" takes it off the leaderboard.
-->
<script lang="ts">
	import { toasts } from '#lib/app/appState.svelte.ts';
	import { eventService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import PlacementPicker from '#lib/features/admin/PlacementPicker.svelte';
	import { choicesFrom, podiumFrom, type PlacementChoice } from '#lib/features/admin/resultEntry.ts';
	import type { PartyEvent } from '#lib/features/events/partyEvent.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';

	interface Props {
		event: PartyEvent;
		people: readonly Participant[];
	}

	let { event, people }: Props = $props();

	// svelte-ignore state_referenced_locally
	let choices: PlacementChoice[] = $state(choicesFrom(event, event.results?.placements ?? []));
	let problem: string | null = $state(null);
	let isSaving = $state(false);

	async function save(submitEvent: SubmitEvent) {
		submitEvent.preventDefault();
		const entry = podiumFrom(event, choices);
		if (!entry.ok) {
			problem = entry.problem;
			return;
		}
		problem = null;
		isSaving = true;
		try {
			await eventService.recordResults(event.slug, entry.placements);
			toasts.show(`Saved the ${event.title} podium. The leaderboard is updated.`, 'success');
		} catch (error) {
			problem = problemMessageOf(error);
		} finally {
			isSaving = false;
		}
	}

	async function clear() {
		try {
			await eventService.clearResults(event.slug);
			choices = choicesFrom(event, []);
			toasts.show(`Cleared the ${event.title} result.`);
		} catch (error) {
			problem = problemMessageOf(error);
		}
	}
</script>

<form class="podium-recorder" onsubmit={save}>
	{#if event.format === 'Teams' && event.teams.length === 0}
		<p class="recorder-note">Add the teams to the event first; the podium picks from them.</p>
	{:else}
		{#each choices as _, index (index)}
			<PlacementPicker {event} place={index + 1} {people} bind:choice={choices[index]} />
		{/each}
		{#if problem}<FormProblem message={problem} />{/if}
		<div class="recorder-actions">
			<Button type="submit" disabled={isSaving}>{event.results ? 'Save the new podium' : 'Save the podium'}</Button>
			{#if event.results}
				<Button variant="text" onclick={clear}>Clear the result</Button>
			{/if}
		</div>
	{/if}
</form>

<style>
	.podium-recorder {
		display: grid;
		gap: 14px;
		max-width: 640px;
	}

	.recorder-note {
		margin: 0;
		color: var(--tcz-text-soft);
	}

	.recorder-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
		margin-top: 6px;
	}
</style>
