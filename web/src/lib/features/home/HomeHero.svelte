<!--
	The first view of the landing page: the night sky over Cebu from the hills of Busay.
	The name and the night up in the sky. The city itself (BusayCity) sits right under this section, so together they
	fill the first screen. When the doors open the countdown gives way to what's on now; after the party it's a wrap.
-->
<script lang="ts">
	import { liveClock } from '#lib/app/appState.svelte.ts';
	import Badge from '#lib/components/Badge.svelte';
	import Button from '#lib/components/Button.svelte';
	import NightCountdown from '#lib/components/NightCountdown.svelte';
	import GuestListButton from '#lib/features/join/GuestListButton.svelte';
	import type { VenueBasics } from '#lib/features/location/venue.ts';
	import { countdownDayLabel, countdownUntil } from '#lib/features/party/countdown.ts';
	import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
	import { partyPhaseAt } from '#lib/features/party/partyPhase.ts';
	import type { PartyEvent } from '#lib/features/events/partyEvent.ts';
	import { programSnapshot } from '#lib/features/events/programSnapshot.ts';
	import { dayAndDate, time } from '#lib/shared/time/partyTime.ts';
	import { heroDateLine, venueArea } from './heroLines.ts';

	interface Props {
		party: PartyDetails;
		venue: VenueBasics;
		events: readonly PartyEvent[];
		isSignedIn: boolean;
	}

	let { party, venue, events, isSignedIn }: Props = $props();

	const phase = $derived(partyPhaseAt(liveClock.now, party));

	const countdown = $derived(countdownUntil(liveClock.now, party.startsAt));
	const snapshot = $derived(programSnapshot(events, liveClock.now, party.endsAt));

	const countdownLabel = $derived(
		countdown.isUnderADay ? countdownDayLabel(liveClock.now, party.startsAt) : 'Doors open in'
	);
</script>

<section class="hero" aria-labelledby="hero-title">
	<div class="hero-sky landing-wrap">
		<!-- data-arrival-part: what the landing page's arrival (LandingArrival) strikes on and settles. -->
		<h1 id="hero-title" class="hero-title" tabindex="-1" data-arrival-part="title">
			<span class="hero-word" data-arrival-part="title-word">The</span><span
				class="hero-word hero-word--light"
				data-arrival-part="title-word">Christmas</span
			><span class="hero-word" data-arrival-part="title-word">Zone</span>
		</h1>

		<div class="hero-row">
			<div class="hero-facts">
				<p class="hero-date" data-arrival-part="fact">
					<span class="visually-hidden">{heroDateLine(party, venue)}</span>
					<span aria-hidden="true">{dayAndDate(party.startsAt)}</span>
					<span class="hero-date-dot" aria-hidden="true"></span>
					<span aria-hidden="true">{time(party.startsAt)}</span>
					<span class="hero-date-dot hero-date-dot--wraps" aria-hidden="true"></span>
					<span class="hero-date-place" aria-hidden="true">{venue.name}, {venueArea(venue)}</span>
					{#if !party.isDateConfirmed}<Badge tone="tbc" title="The date isn't confirmed yet"
							>Date TBC</Badge
						>{/if}
				</p>
				<div class="hero-actions" data-arrival-part="fact">
					{#if isSignedIn}
						<Button href="/program" size="large" endIcon="arrow-right">Open the program</Button>
					{:else}
						<GuestListButton />
					{/if}
					<a href="#the-crew" class="hero-secondary">Meet the crew</a>
				</div>
			</div>

			<div class="hero-clock" aria-live="polite" data-arrival-part="fact">
				{#if phase === 'Before'}
					<p class="hero-clock-label">{countdownLabel}</p>
					<NightCountdown value={countdown} />
				{:else if phase === 'Live'}
					<!-- Live is carried by the sodium light on the heading line itself, not a label above it. -->
					<p class="hero-now hero-now--live">
						<span class="hero-live-light" aria-hidden="true"></span>
						<span class="visually-hidden">Live now:</span>
						{snapshot.current?.title ?? 'Doors are open'}
					</p>
					{#if snapshot.next}
						<p class="hero-next">
							<span>Up next</span>
							<span class="hero-next-time data">{time(snapshot.next.startsAt)}</span>
							<span class="hero-next-title">{snapshot.next.title}</span>
						</p>
					{/if}
				{:else}
					<p class="hero-now">That's a wrap.</p>
					<p class="hero-next">The awards are unsealed and the final scores are in.</p>
					{#if isSignedIn}
						<div class="hero-after-links">
							<a href="/awards" class="link-row">The awards</a>
							<a href="/leaderboard" class="link-row">Final leaderboard</a>
						</div>
					{/if}
				{/if}
			</div>
		</div>
	</div>

</section>

<style>
	/* The sky of the first screen: whatever the city band below leaves. */
	.hero {
		position: relative;
		display: flex;
		flex-direction: column;
		min-height: calc(100svh - var(--tcz-top-bar) - var(--tcz-city-stage));
	}

	/* Signed-in phones have the tab bar along the bottom: keep the whole city (and the house) above it. */
	@media (max-width: 959px) {
		:global(.app-main--signed-in) .hero {
			min-height: calc(100svh - var(--tcz-top-bar) - var(--tcz-bottom-bar) - var(--tcz-city-stage));
		}
	}

	/* The sky takes whatever the city leaves, and the name floats in its upper middle. */
	.hero-sky {
		position: relative;
		z-index: 1;
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		justify-content: center;
		width: 100%;
		padding-top: 16px;
		padding-bottom: clamp(24px, 6vh, 64px);
	}

	/* Phones: three stacked words. From 760px: one line, poster scale. */
	.hero-title {
		margin: 0 0 0 -0.04em;
		font-size: clamp(3.6rem, 18vw, 5.5rem);
		font-weight: 800;
		line-height: 0.88;
		letter-spacing: -0.04em;
	}

	.hero-word {
		display: block;
	}

	.hero-word--light {
		font-weight: 250;
		letter-spacing: -0.035em;
	}

	@media (min-width: 760px) {
		.hero-title {
			font-size: min(9.4vw, 8.6rem);
			white-space: nowrap;
		}

		.hero-word {
			display: inline;
		}
	}

	.hero-row {
		display: grid;
		gap: 24px;
		margin-top: clamp(20px, 4vh, 40px);
	}

	@media (min-width: 900px) {
		.hero-row {
			grid-template-columns: minmax(0, 1fr) auto;
			align-items: start;
			gap: 48px;
		}
	}

	.hero-date {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 12px;
		margin: 0;
		font-size: clamp(1.05rem, 2.6vw, 1.45rem);
		font-weight: 600;
		line-height: 1.35;
		color: var(--tcz-text);
	}

	/* The separators are small lights. */
	.hero-date-dot {
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: var(--tcz-text-faint);
	}

	/* Phones: the place gets its own line instead of leaving a dot dangling at the end of the first. */
	@media (max-width: 599px) {
		.hero-date-dot--wraps {
			display: none;
		}

		.hero-date-place {
			flex-basis: 100%;
		}
	}

	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px 28px;
		margin-top: clamp(18px, 3vh, 28px);
	}

	.hero-secondary {
		font-weight: 700;
		color: var(--tcz-text);
		text-underline-offset: 6px;
	}

	/* The clock: small and exact, set against a hairline on its left. */
	.hero-clock {
		display: grid;
		justify-items: start;
		gap: 8px;
		padding-left: 0;
	}

	@media (min-width: 900px) {
		.hero-clock {
			min-width: 300px;
			padding-left: 24px;
			border-left: 1px solid var(--tcz-edge);
		}
	}

	.hero-clock-label {
		margin: 0;
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--tcz-text-soft);
	}

	.hero-now {
		margin: 0;
		max-width: 18ch;
		font-size: clamp(1.4rem, 3vw, 1.9rem);
		font-weight: 800;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	/* Live: the heading itself carries it, a sodium light on its first line and the words in sodium. */
	.hero-now--live {
		display: flex;
		align-items: baseline;
		gap: 0.45em;
		color: var(--tcz-sodium);
	}

	.hero-live-light {
		width: 0.36em;
		height: 0.36em;
		flex: none;
		border-radius: 50%;
		background: var(--tcz-sodium);
		transform: translateY(-0.12em);
	}

	/* "Up next", then the time as one mono unit, a hairline, then the title. */
	.hero-next {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 10px;
		margin: 0;
		max-width: 36ch;
		font-size: 0.95rem;
		color: var(--tcz-text-soft);
	}

	.hero-next-time {
		white-space: nowrap;
		color: var(--tcz-text);
	}

	.hero-next-title {
		display: inline-flex;
		align-items: baseline;
		gap: 10px;
		font-weight: 700;
		color: var(--tcz-text);
	}

	.hero-next-title::before {
		content: '';
		align-self: center;
		width: 14px;
		height: 1px;
		background: var(--tcz-slate-bright);
	}

	.hero-after-links {
		display: flex;
		gap: 20px;
	}

	@media (max-width: 759px) {
		.hero-row {
			gap: 20px;
		}

		.hero-actions {
			gap: 12px 20px;
		}

		.hero-sky {
			padding-bottom: 20px;
		}
	}

	/* The opening (the title striking on, then the facts) is the landing page's arrival: see LandingArrival. */
</style>
