<!-- One podium place in the podium recorder: a team, a pair, or one person, depending on the event's format. -->
<script lang="ts">
	import SelectField from '#lib/components/SelectField.svelte';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import { ordinalOf, type PlacementChoice, type PodiumEvent } from './resultEntry.ts';

	interface Props {
		event: PodiumEvent;
		place: number;
		people: readonly Participant[];
		choice: PlacementChoice;
	}

	let { event, place, people, choice = $bindable() }: Props = $props();

	const personOptions = $derived(
		people.map((person) => ({ value: person.slug, label: `${person.tag} · ${person.fullName}` }))
	);
	const teamOptions = $derived(event.teams.map((team) => ({ value: team.name, label: team.name })));
	const ordinal = $derived(ordinalOf(place));
</script>

<div class="placement">
	<span class="placement-place placement-place--{place}" aria-hidden="true">{ordinal}</span>
	<div class="placement-fields">
		{#if event.format === 'Teams'}
			<SelectField
				label="{ordinal} place team"
				hideLabel
				options={teamOptions}
				placeholder="Pick a team"
				bind:value={() => choice.primary, (primary) => (choice = { ...choice, primary })}
			/>
		{:else}
			<SelectField
				label={event.format === 'Pairs' ? `${ordinal} place, partner 1` : `${ordinal} place`}
				hideLabel
				options={personOptions}
				placeholder={event.format === 'Pairs' ? 'Partner 1' : 'Pick someone'}
				bind:value={() => choice.primary, (primary) => (choice = { ...choice, primary })}
			/>
			{#if event.format === 'Pairs'}
				<SelectField
					label="{ordinal} place, partner 2"
					hideLabel
					options={personOptions}
					placeholder="Partner 2"
					bind:value={() => choice.partner, (partner) => (choice = { ...choice, partner })}
				/>
			{/if}
		{/if}
	</div>
</div>

<style>
	.placement {
		display: grid;
		grid-template-columns: 44px minmax(0, 1fr);
		align-items: center;
		gap: 10px;
	}

	.placement-fields {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	.placement-place {
		width: 44px;
		font-family: var(--tcz-font-data);
		font-size: 1.05rem;
		color: var(--tcz-text-soft);
	}

	/* The podium's own lights: sodium for the winner, LED for 2nd, dim blue for 3rd. */
	.placement-place--1 {
		color: var(--tcz-sodium);
	}

	.placement-place--3 {
		color: var(--tcz-dim-blue);
	}

	.placement-fields > :global(.field) {
		flex: 1 1 160px;
	}
</style>
