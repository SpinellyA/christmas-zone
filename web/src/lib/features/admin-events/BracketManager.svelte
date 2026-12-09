<!--
	Host: run a tournament's bracket. First pick who's playing (joined friends, by face) and seed it: the order is
	shuffled, and byes go to the top seeds. Then tap the winner of each match that's ready. Tapping the other player
	of a decided match changes its winner; the undo button clears it. If that would clear later matches (they were
	played with someone else), the manager says which ones and asks first. Deciding the final writes the podium.
-->
<script lang="ts">
	import { toasts } from '#lib/app/appState.svelte.ts';
	import { eventService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import PeopleChoice from '#lib/components/PeopleChoice.svelte';
	import type { BracketMatch } from '#lib/features/events/bracket.ts';
	import BracketView from '#lib/features/events/BracketView.svelte';
	import type { PartyEvent } from '#lib/features/events/partyEvent.ts';
	import { allMatches, decidedMatchesAfter } from '#lib/features/events/singleEliminationBracket.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';

	interface Props {
		event: PartyEvent;
		/** The joined, who can play. */
		people: readonly Participant[];
		peopleBySlug: ReadonlyMap<string, Participant>;
	}

	let { event, people, peopleBySlug }: Props = $props();

	interface PendingChange {
		readonly match: BracketMatch;
		readonly winnerSlug: string | null;
		readonly cleared: readonly BracketMatch[];
	}

	// svelte-ignore state_referenced_locally
	let isPicking = $state(event.bracket === null);
	// svelte-ignore state_referenced_locally
	let entrants: string[] = $state([...(event.bracket?.entrantSlugs ?? [])]);
	let pending: PendingChange | null = $state(null);
	let busyMatchId: string | null = $state(null);
	let problem: string | null = $state(null);

	const bracket = $derived(event.bracket);
	const progress = $derived.by(() => {
		if (!bracket) {
			return null;
		}
		const playable = allMatches(bracket).filter((match) => match.status !== 'Bye');
		return { played: playable.filter((match) => match.status === 'Decided').length, total: playable.length };
	});

	function roundNameOf(match: BracketMatch): string {
		return bracket?.rounds.find((round) => round.round === match.round)?.name ?? `Round ${match.round}`;
	}

	function describe(match: BracketMatch): string {
		const name = roundNameOf(match);
		const count = bracket?.rounds.find((round) => round.round === match.round)?.matches.length ?? 1;
		return count > 1 ? `${name} match ${match.position}` : name;
	}

	async function seed() {
		problem = null;
		try {
			await eventService.setEntrants(event.slug, entrants);
			isPicking = false;
			toasts.show(`The ${event.title} bracket is up: ${entrants.length} players.`, 'success');
		} catch (error) {
			problem = problemMessageOf(error);
		}
	}

	function pick(match: BracketMatch, winnerSlug: string) {
		if (match.winnerSlug === winnerSlug) {
			return; // already the winner
		}
		ask(match, winnerSlug);
	}

	function undo(match: BracketMatch) {
		ask(match, null);
	}

	/** Changes that clear later results wait for a yes; the rest go straight through. */
	function ask(match: BracketMatch, winnerSlug: string | null) {
		if (!bracket) {
			return;
		}
		const cleared = match.status === 'Decided' ? decidedMatchesAfter(bracket, match.id) : [];
		if (cleared.length > 0) {
			pending = { match, winnerSlug, cleared };
			return;
		}
		void record(match, winnerSlug);
	}

	async function record(match: BracketMatch, winnerSlug: string | null) {
		pending = null;
		problem = null;
		busyMatchId = match.id;
		try {
			const saved = await eventService.recordMatchWinner(event.slug, match.id, winnerSlug);
			if (saved.bracket?.championSlug && match.round === saved.bracket.rounds.length) {
				const champion = peopleBySlug.get(saved.bracket.championSlug)?.tag ?? saved.bracket.championSlug;
				toasts.show(`${champion} wins the ${event.title}. The podium is on the leaderboard.`, 'success');
			}
		} catch (error) {
			problem = problemMessageOf(error);
		} finally {
			busyMatchId = null;
		}
	}
</script>

<div class="bracket-manager">
	{#if isPicking || !bracket}
		<div class="entrants">
			<PeopleChoice label="Who's playing" {people} mode="many" bind:value={entrants} />
			<p class="manager-note">
				{entrants.length} picked. The seeding is shuffled, and if the numbers don't fill the bracket the top
				seeds get a bye straight into round 2.
				{#if bracket}Seeding again starts the bracket over and clears every result in it.{/if}
			</p>
			<div class="manager-actions">
				<Button onclick={seed} disabled={entrants.length < 2}>
					{bracket ? 'Seed it again' : 'Seed the bracket'}
				</Button>
				{#if bracket}
					<Button variant="text" onclick={() => (isPicking = false)}>Keep the current bracket</Button>
				{/if}
			</div>
		</div>
	{:else}
		<div class="manager-head">
			{#if progress}
				<p class="manager-progress">
					<span class="data">{progress.played}</span> of <span class="data">{progress.total}</span> matches
					played. {bracket.championSlug ? 'The podium is written.' : 'The podium writes itself when the final is decided.'}
				</p>
			{/if}
			<Button variant="text" size="small" onclick={() => (isPicking = true)}>Change the players</Button>
		</div>

		{#if pending}
			<div class="pending" role="alertdialog" aria-labelledby="pending-title">
				<p id="pending-title" class="pending-title">
					{pending.winnerSlug === null
						? `Undo ${describe(pending.match)}?`
						: `Change the winner of ${describe(pending.match)} to ${peopleBySlug.get(pending.winnerSlug)?.tag ?? pending.winnerSlug}?`}
				</p>
				<p class="pending-body">
					That clears {pending.cleared.length === 1 ? 'a later result' : `${pending.cleared.length} later results`}
					played with the old winner: {pending.cleared.map(describe).join(', ')}{bracket.championSlug ? ', and the podium' : ''}.
				</p>
				<div class="manager-actions">
					<Button onclick={() => pending && record(pending.match, pending.winnerSlug)}>
						{pending.winnerSlug === null ? 'Undo it' : 'Change the winner'}
					</Button>
					<Button variant="text" onclick={() => (pending = null)}>Keep it as it is</Button>
				</div>
			</div>
		{/if}

		<BracketView {bracket} people={peopleBySlug} viewerSlug={null} onPick={pick} onUndo={undo} {busyMatchId} />
	{/if}
	{#if problem}<FormProblem message={problem} />{/if}
</div>

<style>
	.bracket-manager {
		display: grid;
		gap: 20px;
	}

	.entrants {
		display: grid;
		gap: 14px;
	}

	.manager-note {
		margin: 0;
		max-width: 56ch;
		font-size: 0.92rem;
		line-height: 1.5;
		color: var(--tcz-text-soft);
	}

	.manager-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 8px 20px;
	}

	.manager-progress {
		margin: 0;
		color: var(--tcz-text-soft);
	}

	.manager-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
	}

	/* The question before clearing later results: a patch of sky on a dashed hairline, right above the bracket. */
	.pending {
		display: grid;
		gap: 10px;
		padding: 16px 0;
		border-block: 1px dashed var(--tcz-slate-bright);
	}

	.pending-title {
		margin: 0;
		font-size: 1.1rem;
		font-weight: 800;
	}

	.pending-body {
		margin: 0;
		max-width: 60ch;
		color: var(--tcz-text-soft);
	}
</style>
