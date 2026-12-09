<!--
	The player card: made to be screenshotted and shared. A tall black plate with a hairline edge, like a night
	sign at a lookout. Up top, a slice of the city at night with this friend's light picked out and named;
	then their photo (or the default PFP) beside their tag, big, and their full name, Points / Rank / Wins, and the night and
	place. Their light in the city and their avatar glow their own colour. The viewer's own card is edged in sodium. It keeps about 5:7 proportions at every width.
-->
<script lang="ts">
	import CityLights from '#lib/features/city-lights/CityLights.svelte';
	import { placeFriendLights } from '#lib/features/city-lights/friendLights.ts';
	import type { LeaderboardEntry } from '#lib/features/leaderboard/leaderboardEntry.ts';
	import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
	import { glowColorOrFallback } from '#lib/features/participants/glowColor.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import { dayAndDate, shortDate, year } from '#lib/shared/time/partyTime.ts';
	import PersonAvatar from './PersonAvatar.svelte';

	interface Props {
		person: Participant;
		/** Points, rank and wins so far; null hides the stat strip. */
		score: LeaderboardEntry | null;
		party: PartyDetails;
		venueName: string;
		/** How much of the city is lit (follows the countdown). */
		lit: number;
		isViewer?: boolean;
	}

	let { person, score, party, venueName, lit, isViewer = false }: Props = $props();

	// Their spot in this slice of the city, the same every time.
	const spot = $derived(
		placeFriendLights([{ slug: person.slug, label: person.tag }], `card:${person.slug}`)[0]
	);
</script>

<article class="player-card" class:player-card--you={isViewer} aria-label="{person.tag}'s player card">
	<header class="player-top">
		<span>{party.name}</span>
		{#if person.joinedAt !== null}
			<span>In since <span class="data">{shortDate(person.joinedAt)}</span></span>
		{/if}
	</header>

	<div class="player-view">
		<CityLights seed="card:{person.slug}" count={150} {lit} withShore={false}>
			<span
				class="player-spot"
				style:--x={spot.x}
				style:--y={spot.y}
				style:--person-color={glowColorOrFallback(person.color)}
				aria-hidden="true"
			>
				<span class="player-spot-ring"></span>
				<span class="player-spot-light"></span>
				<span class="player-spot-tag">{person.tag}</span>
			</span>
		</CityLights>
	</div>

	<div class="player-id">
		<PersonAvatar {person} size="var(--player-face)" />
		<div class="player-names">
			<h1 class="player-name" tabindex="-1">{person.tag}</h1>
			<p class="player-full-name">{person.fullName}</p>
		</div>
	</div>

	{#if score}
		<dl class="player-stats">
			<div>
				<dt>Points</dt>
				<dd class="data">{score.points}</dd>
			</div>
			<div>
				<dt>Rank</dt>
				<dd class="data">#{score.rank}</dd>
			</div>
			<div>
				<dt>{score.gamesWon === 1 ? 'Win' : 'Wins'}</dt>
				<dd class="data">{score.gamesWon}</dd>
			</div>
		</dl>
	{/if}

	<footer class="player-foot">
		<span>{dayAndDate(party.startsAt)}, {year(party.startsAt)}</span>
		<span>{venueName}</span>
	</footer>
</article>

<style>
	.player-card {
		position: relative;
		display: flex;
		flex-direction: column;
		width: min(100%, 390px);
		aspect-ratio: 5 / 7;
		padding: 18px 20px 16px;
		/* clip, not hidden: a clipping (non-scrolling) box still grows past 5:7 when the content is taller. */
		overflow: clip;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: var(--tcz-radius);
		background: var(--tcz-sky);
	}

	.player-card--you {
		border-color: var(--tcz-sodium);
	}

	.player-top,
	.player-foot {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		font-size: 0.72rem;
		color: var(--tcz-text-faint);
	}

	/* The slice of the city: edge to edge across the card, under a hairline. */
	.player-view {
		position: relative;
		height: 34%;
		min-height: 120px;
		margin: 14px -20px 18px;
		border-block: 1px solid var(--tcz-edge);
	}

	.player-view > :global(.city) {
		position: absolute;
		inset: 0;
	}

	/* Their light, ringed and named on a hairline leader. */
	.player-spot {
		position: absolute;
		left: calc(var(--x) * 100%);
		top: calc(var(--y) * 100%);
		width: 0;
		height: 0;
		z-index: 1;
	}

	.player-spot-light,
	.player-spot-ring {
		position: absolute;
		border-radius: 50%;
		transform: translate(-50%, -50%);
	}

	.player-spot-light {
		width: 9px;
		height: 9px;
		background: var(--person-color);
		box-shadow: 0 0 6px color-mix(in srgb, var(--person-color) 60%, transparent);
	}

	.player-spot-ring {
		width: 26px;
		height: 26px;
		border: 1px solid var(--person-color);
		opacity: 0.7;
	}

	.player-spot-tag {
		position: absolute;
		left: -0.5px;
		bottom: 16px;
		padding: 0 0 14px 8px;
		border-left: 1px solid var(--tcz-slate-bright);
		font-size: 0.85rem;
		font-weight: 700;
		line-height: 1;
		white-space: nowrap;
	}

	.player-card--you .player-spot-tag {
		color: var(--tcz-sodium);
	}

	/* Their face (or the default PFP) beside their tag, like a portrait on a pass. */
	.player-id {
		--player-face: clamp(72px, 22vw, 92px);
		display: flex;
		align-items: center;
		gap: 16px;
		min-width: 0;
	}

	.player-names {
		min-width: 0;
	}

	.player-name {
		margin: 0;
		font-size: clamp(2rem, 9vw, 2.8rem);
		font-weight: 800;
		line-height: 0.95;
		letter-spacing: -0.035em;
		overflow-wrap: anywhere;
	}

	.player-full-name {
		margin: 8px 0 0;
		font-size: 1.05rem;
		font-weight: 600;
		line-height: 1.3;
		color: var(--tcz-text-soft);
		text-wrap: balance;
	}

	.player-card--you .player-name {
		color: var(--tcz-sodium);
	}

	.player-stats {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		margin: auto 0 0;
		padding: 12px 0;
		border-block: 1px solid var(--tcz-edge);
	}

	.player-stats > div + div {
		padding-left: 14px;
		border-left: 1px solid var(--tcz-edge);
	}

	.player-stats dt {
		font-size: 0.72rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.player-stats dd {
		margin: 2px 0 0;
		font-size: 1.6rem;
		font-weight: 500;
		line-height: 1.1;
	}

	.player-foot {
		margin-top: 14px;
	}

	/* No scores yet: the night and place sit on the bottom edge on their own. */
	.player-id + .player-foot {
		margin-top: auto;
	}

	@media (prefers-reduced-motion: no-preference) {
		.player-card {
			animation: card-arrive 0.8s var(--tcz-ease) both;
		}
	}

	@keyframes card-arrive {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}
</style>
