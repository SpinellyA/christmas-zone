<!--
	TV panel: the top five, big enough to read from the sofa. Each score is also a string of lights,
	so the gaps between friends read from across the room. The leader is the one sodium row (the winner so far).
-->
<script lang="ts">
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import type { LeaderboardEntry } from '#lib/features/leaderboard/leaderboardEntry.ts';
	import { leaderLineFor } from '#lib/features/leaderboard/leaderLine.ts';
	import PointLights from '#lib/features/leaderboard/PointLights.svelte';

	interface Props {
		entries: readonly LeaderboardEntry[];
	}

	let { entries }: Props = $props();
</script>

<h2 class="tv-headline tv-board-title">Leaderboard</h2>
<p class="tv-signpost">{leaderLineFor(entries)}</p>
<ol class="tv-board">
	{#each entries.slice(0, 5) as entry (entry.participant.slug)}
		{@const isLeader = entry.rank === 1 && entry.points > 0}
		<li class="tv-board-row" class:tv-board-row--first={isLeader}>
			<span class="tv-board-rank data">{entry.rank}</span>
			<PersonAvatar person={entry.participant} size="1.9em" lit={isLeader} />
			<span class="tv-board-name">{entry.participant.tag}</span>
			<span class="tv-board-lights"><PointLights points={entry.points} isYours={isLeader} /></span>
			<span class="tv-board-points data">
				{entry.points}<span class="tv-board-unit">pts</span>
			</span>
		</li>
	{/each}
</ol>

<style>
	.tv-board-title {
		font-size: 2.6em;
	}

	.tv-board {
		margin: 0.6em 0 0;
		padding: 0;
		list-style: none;
	}

	/* Hairline rows, like every other list on the site; only the leader is lit in sodium. */
	.tv-board-row {
		display: grid;
		grid-template-columns: 1.6em auto minmax(0, 6em) minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.9em;
		padding: 0.28em 0;
	}

	.tv-board-row + .tv-board-row {
		border-top: 1px solid var(--tcz-edge);
	}

	.tv-board-rank {
		font-size: 1.5em;
		color: var(--tcz-text-faint);
	}

	.tv-board-name {
		font-size: 1.6em;
		font-weight: 800;
		line-height: 1.1;
		letter-spacing: -0.02em;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.tv-board-lights {
		--point-size: 0.42em;
		--point-gap: 0.3em;
	}

	.tv-board-points {
		font-size: 1.6em;
		font-weight: 500;
		text-align: right;
	}

	.tv-board-unit {
		margin-left: 0.3em;
		font-size: 0.5em;
		color: var(--tcz-text-faint);
	}

	.tv-board-row--first .tv-board-rank,
	.tv-board-row--first .tv-board-name,
	.tv-board-row--first .tv-board-points {
		color: var(--tcz-sodium);
	}
</style>
