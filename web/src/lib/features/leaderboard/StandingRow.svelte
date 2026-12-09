<!--
	One place below the podium: the rank, their photo, their name, their points as a string of lights, the total.
	Your own row is in sodium.
-->
<script lang="ts">
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import type { LeaderboardEntry } from './leaderboardEntry.ts';
	import PointLights from './PointLights.svelte';

	interface Props {
		entry: LeaderboardEntry;
		isYou: boolean;
	}

	let { entry, isYou }: Props = $props();
</script>

<a
	href="/participants/{entry.participant.slug}"
	class="standing"
	class:standing--you={isYou}
	aria-current={isYou ? 'true' : undefined}
>
	<span class="standing-rank data">{entry.rank}</span>
	<PersonAvatar person={entry.participant} size="36px" />
	<span class="standing-name">
		<span class="row-title">{entry.participant.tag}</span>
		{#if isYou}<span class="standing-you">That's you</span>{/if}
	</span>
	<span class="standing-lights"><PointLights points={entry.points} isYours={isYou} /></span>
	<span class="standing-points data">
		{entry.points}<span class="standing-unit">{entry.points === 1 ? 'pt' : 'pts'}</span>
	</span>
</a>

<style>
	.standing {
		display: grid;
		grid-template-columns: 2rem 36px minmax(0, 1fr) auto;
		align-items: center;
		gap: 14px;
		padding: 14px 0;
		color: inherit;
		text-decoration: none;
	}

	.standing-lights {
		display: none;
	}

	@media (min-width: 640px) {
		.standing {
			grid-template-columns: 3rem 36px minmax(0, 12rem) minmax(0, 1fr) auto;
			gap: 20px;
		}

		.standing-lights {
			display: block;
		}
	}

	.standing:hover .row-title,
	.standing:focus-visible .row-title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
	}

	.standing-rank {
		font-size: 1.15rem;
		color: var(--tcz-text-faint);
	}

	.standing-name {
		min-width: 0;
	}

	.standing-you {
		display: block;
		margin-top: 2px;
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--tcz-sodium);
	}

	.standing-points {
		font-size: 1.25rem;
		font-weight: 600;
		color: var(--tcz-text);
	}

	.standing-unit {
		margin-left: 4px;
		font-size: 0.8rem;
		color: var(--tcz-text-faint);
	}

	.standing--you .row-title,
	.standing--you .standing-rank,
	.standing--you .standing-points {
		color: var(--tcz-sodium);
	}
</style>
