<!--
	The teams of a Teams game: each team is a name and its members, picked by face. Someone already on another team
	is dimmed with that team's name, so nobody lands on two. Add or remove teams (up to 12).
-->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import PeopleChoice from '#lib/components/PeopleChoice.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import type { TeamDraft } from '#lib/features/events/eventDraft.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';

	interface Props {
		teams: TeamDraft[];
		people: readonly Participant[];
		error?: string | null;
	}

	let { teams = $bindable(), people, error = null }: Props = $props();

	const MAX_TEAMS = 12;

	/** Who is already on a team other than this one, and which. */
	function takenElsewhere(index: number): Map<string, string> {
		const taken = new Map<string, string>();
		teams.forEach((team, position) => {
			if (position !== index) {
				team.memberSlugs.forEach((slug) => taken.set(slug, `On ${team.name.trim() || `team ${position + 1}`}`));
			}
		});
		return taken;
	}

	function setTeam(index: number, change: Partial<TeamDraft>) {
		teams = teams.map((team, position) => (position === index ? { ...team, ...change } : team));
	}

	function add() {
		teams = [...teams, { name: `Team ${teams.length + 1}`, memberSlugs: [] }];
	}

	function remove(index: number) {
		teams = teams.filter((_, position) => position !== index);
	}
</script>

<div class="teams-editor">
	{#if teams.length === 0}
		<p class="teams-empty">No teams yet. A Teams game needs at least two.</p>
	{/if}
	{#each teams as team, index (index)}
		<section class="team-block" aria-label="Team {index + 1}">
			<div class="team-head">
				<TextField
					label="Team {index + 1} name"
					required
					maxlength={40}
					bind:value={() => team.name, (name) => setTeam(index, { name })}
				/>
				<Button variant="text" size="small" onclick={() => remove(index)}>Remove team</Button>
			</div>
			<PeopleChoice
				label="Who's on {team.name.trim() || `team ${index + 1}`}"
				{people}
				mode="many"
				unavailable={takenElsewhere(index)}
				bind:value={() => team.memberSlugs, (memberSlugs) => setTeam(index, { memberSlugs: memberSlugs as string[] })}
			/>
		</section>
	{/each}
	{#if error}<p class="teams-error">{error}</p>{/if}
	{#if teams.length < MAX_TEAMS}
		<div><Button variant="outlined" size="small" startIcon="plus" onclick={add}>Add a team</Button></div>
	{/if}
</div>

<style>
	.teams-editor {
		display: grid;
		gap: 20px;
	}

	.teams-empty {
		margin: 0;
		font-size: 0.92rem;
		color: var(--tcz-text-faint);
	}

	/* Each team under its own hairline, never boxed. */
	.team-block {
		display: grid;
		gap: 12px;
		padding-top: 16px;
		border-top: 1px solid var(--tcz-edge);
	}

	.team-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 8px 16px;
	}

	.team-head > :global(.field) {
		flex: 1 1 220px;
	}

	.teams-error {
		margin: 0;
		font-size: 0.9rem;
		font-weight: 600;
	}
</style>
