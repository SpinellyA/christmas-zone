<!--
	A single-elimination bracket in the lights grammar. Each match is two players on a hairline bracket stroke; the
	winner's light is on, the loser's is switched off, a bye is a dashed ring that says the player goes straight
	through, and a slot still waiting for its player is a dashed ring with "To be decided". The champion stands at
	the end in sodium (the winner's light), with a crown.
	Desktop: rounds as columns, left to right, joined by hairline strokes. Phones: rounds stacked, champion first.
	With `onPick` (the Host's bracket manager) the players of a playable match are buttons: tap the winner.
-->
<script lang="ts">
	import IconButton from '#lib/components/IconButton.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import type { Bracket, BracketMatch } from './bracket.ts';

	interface Props {
		bracket: Bracket;
		people: ReadonlyMap<string, Participant>;
		viewerSlug: string | null;
		/** The Host taps a player to make them the winner. */
		onPick?: (match: BracketMatch, winnerSlug: string) => void;
		/** The Host undoes a decided match. */
		onUndo?: (match: BracketMatch) => void;
		/** A match whose save is on its way, so its buttons rest. */
		busyMatchId?: string | null;
	}

	let { bracket, people, viewerSlug, onPick, onUndo, busyMatchId = null }: Props = $props();

	const champion = $derived(bracket.championSlug ? (people.get(bracket.championSlug) ?? null) : null);
	const isManaging = $derived(onPick !== undefined);

	function nameOf(slug: string): string {
		return people.get(slug)?.tag ?? slug;
	}

	function canPick(match: BracketMatch): boolean {
		return isManaging && (match.status === 'Ready' || match.status === 'Decided') && busyMatchId !== match.id;
	}

	function slotState(match: BracketMatch, slug: string | null): 'won' | 'lost' | 'open' | 'tbd' | 'bye' {
		if (slug === null) {
			return match.status === 'Bye' ? 'bye' : 'tbd';
		}
		if (match.status === 'Bye') {
			return 'won';
		}
		if (match.winnerSlug === null) {
			return 'open';
		}
		return match.winnerSlug === slug ? 'won' : 'lost';
	}
</script>

{#snippet slot(match: BracketMatch, slug: string | null, roundName: string)}
	{@const state = slotState(match, slug)}
	{@const person = slug ? (people.get(slug) ?? null) : null}
	{@const isFinalWinner = state === 'won' && match.round === bracket.rounds.length && match.status === 'Decided'}
	{#if slug && canPick(match)}
		<button
			type="button"
			class="slot slot--{state} slot--button"
			class:slot--champion={isFinalWinner}
			aria-pressed={state === 'won'}
			aria-label="{nameOf(slug)} wins this {roundName} match"
			onclick={() => onPick?.(match, slug)}
		>
			<span class="slot-light" aria-hidden="true"></span>
			{#if person}<PersonAvatar {person} size="26px" />{/if}
			<span class="slot-name" class:is-yours={slug === viewerSlug && !isFinalWinner}>{nameOf(slug)}</span>
			{#if state === 'won'}<span class="slot-mark"><Icon name="check" size={16} /></span>{/if}
		</button>
	{:else}
		<div class="slot slot--{state}" class:slot--champion={isFinalWinner}>
			<span class="slot-light" aria-hidden="true"></span>
			{#if person}
				<PersonAvatar {person} size="26px" />
				<span class="slot-name" class:is-yours={slug === viewerSlug && !isFinalWinner}>
					{nameOf(slug!)}{#if slug === viewerSlug}<span class="visually-hidden"> (you)</span>{/if}
				</span>
				{#if state === 'won' && match.status !== 'Bye'}<span class="visually-hidden">(won)</span>{/if}
			{:else if slug}
				<span class="slot-name">{slug}</span>
			{:else if state === 'bye'}
				<span class="slot-name slot-name--quiet">Bye</span>
			{:else}
				<span class="slot-name slot-name--quiet">To be decided</span>
			{/if}
		</div>
	{/if}
{/snippet}

<div class="bracket" style="--round-count: {bracket.rounds.length}">
	<div class="bracket-champion" class:bracket-champion--crowned={champion !== null}>
		<p class="round-name">Champion</p>
		{#if champion}
			<div class="champion">
				<PersonAvatar person={champion} size="56px" lit />
				<span class="champion-text">
					<span class="champion-crown"><Icon name="crown" size={18} /></span>
					<span class="champion-name">{champion.tag}</span>
					{#if champion.slug === viewerSlug}<span class="champion-you">That's you</span>{/if}
				</span>
			</div>
		{:else}
			<div class="champion champion--waiting">
				<span class="champion-ring" aria-hidden="true"></span>
				<span class="slot-name slot-name--quiet">Crowned after the final</span>
			</div>
		{/if}
	</div>

	{#each bracket.rounds as round (round.round)}
		<section class="round" aria-label={round.name}>
			<h3 class="round-name">{round.name}</h3>
			<ol class="round-matches">
				{#each round.matches as match (match.id)}
					<li class="match match--{match.status.toLowerCase()}">
						<div class="match-slots">
							{@render slot(match, match.playerASlug, round.name)}
							{@render slot(match, match.playerBSlug, round.name)}
						</div>
						{#if match.status === 'Bye'}
							<p class="match-note">Straight through on a bye</p>
						{:else if isManaging && match.status === 'Ready'}
							<p class="match-note">Tap the winner</p>
						{/if}
						{#if onUndo && match.status === 'Decided'}
							<span class="match-undo">
								<IconButton icon="undo" label="Undo the {round.name} match {match.position}" onclick={() => onUndo?.(match)} />
							</span>
						{/if}
					</li>
				{/each}
			</ol>
		</section>
	{/each}
</div>

<style>
	/* Phones: champion first, then each round stacked, its matches one after another. */
	.bracket {
		display: grid;
		gap: 32px;
	}

	.round-name {
		margin: 0 0 12px;
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
		letter-spacing: 0;
	}

	.round-matches {
		display: grid;
		gap: 18px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* A match: two players on a bracket stroke (a hairline down the right side, with short arms to each player). */
	.match {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		column-gap: 4px;
	}

	.match-slots {
		position: relative;
		display: grid;
		padding-right: 18px;
	}

	.match-slots::after {
		content: '';
		position: absolute;
		top: 22px;
		bottom: 22px;
		right: 0;
		width: 12px;
		border: 1px solid var(--tcz-edge);
		border-left: 0;
	}

	.match-note {
		grid-column: 1;
		margin: 2px 0 0;
		font-size: 0.82rem;
		color: var(--tcz-text-faint);
	}

	.match-undo {
		grid-column: 2;
		grid-row: 1;
	}

	.slot {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--tcz-text);
		text-align: left;
	}

	.slot--button {
		width: 100%;
		padding-right: 6px;
		border-radius: var(--tcz-radius-control);
		cursor: pointer;
		transition: background-color 0.2s var(--tcz-ease);
	}

	.slot--button:hover {
		background: rgba(238, 243, 255, 0.08);
	}

	/* Each player's light: on for the winner, off for the loser, a ring while the match is still to play. */
	.slot-light {
		width: 8px;
		height: 8px;
		flex: none;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: 50%;
	}

	.slot-name {
		min-width: 0;
		overflow: hidden;
		font-weight: 700;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.slot-name--quiet {
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.slot-mark {
		display: inline-flex;
		margin-left: auto;
		color: var(--tcz-text-soft);
	}

	.slot--won .slot-light {
		border-color: var(--tcz-city);
		background: var(--tcz-city);
	}

	.slot--lost {
		color: var(--tcz-text-faint);
	}

	.slot--lost .slot-light {
		border-color: transparent;
		background: var(--tcz-light-off);
	}

	.slot--lost :global(.person-avatar) {
		opacity: 0.5;
	}

	.slot--tbd .slot-light,
	.slot--bye .slot-light {
		border-style: dashed;
	}

	/* The final's winner is the winner of the night's tournament: sodium. */
	.slot--champion .slot-light {
		border-color: var(--tcz-sodium);
		background: var(--tcz-sodium);
	}

	.slot--champion .slot-name {
		color: var(--tcz-sodium);
	}

	.champion {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	.champion-text {
		display: grid;
		gap: 2px;
	}

	.champion-crown {
		display: inline-flex;
		color: var(--tcz-sodium);
	}

	.champion-name {
		font-size: clamp(1.4rem, 4vw, 1.8rem);
		font-weight: 800;
		line-height: 1.05;
		letter-spacing: -0.02em;
		color: var(--tcz-sodium);
	}

	.champion-you {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-soft);
	}

	.champion--waiting {
		min-height: 56px;
	}

	.champion-ring {
		width: 56px;
		height: 56px;
		flex: none;
		border: 1px dashed var(--tcz-slate-bright);
		border-radius: 50%;
	}

	/* Desktop: the rounds side by side, each match centred on the pair it comes from, the champion at the end. */
	@media (min-width: 900px) {
		.bracket {
			grid-auto-flow: column;
			grid-auto-columns: minmax(190px, 1fr);
			gap: 0 28px;
			overflow-x: auto;
			padding-bottom: 8px;
		}

		.bracket-champion {
			order: 1;
			align-self: center;
		}

		.round {
			display: flex;
			flex-direction: column;
		}

		.round-matches {
			flex: 1;
			display: flex;
			flex-direction: column;
			justify-content: space-around;
			gap: 24px;
		}

		/* The arm out of each match to the next round. */
		.match-slots::before {
			content: '';
			position: absolute;
			top: 50%;
			right: -28px;
			width: 28px;
			height: 1px;
			background: var(--tcz-edge);
		}

		/* A bye's stroke is dashed: nobody played it. */
		.match--bye .match-slots::after {
			border-style: dashed;
		}
	}
</style>
