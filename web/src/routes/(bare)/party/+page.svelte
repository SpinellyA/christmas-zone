<!--
	Party Mode, the TV in the room: the same night view as the landing page, at the scale of a wall.
	The sky holds the words; the city runs along the bottom with the TCZ House picked out in sodium.
	The left two-thirds of the sky rotate through panels every 12 seconds, named in a row of lights underneath;
	the right third is a fixed clock. A "Breaking" announcement switches the whole screen over for 8 seconds.
	Everything is sized in em from one root size based on the viewport, so it fills a 1080p TV and shrinks with the window.
-->
<script lang="ts">
	import '#lib/features/party-mode/tv.css';
	import { liveClock, liveParty } from '#lib/app/appState.svelte.ts';
	import {
		announcementService,
		eventService,
		gameResultService,
		leaderboardService,
		participantService
	} from '#lib/app/services.ts';
	import { followGuestList } from '#lib/features/participants/followGuestList.ts';
	import { hasJoined, type Participant } from '#lib/features/participants/participant.ts';
	import type { Announcement } from '#lib/features/announcements/announcement.ts';
	import { newestAnnouncement } from '#lib/features/announcements/newestAnnouncement.ts';
	import CityStage from '#lib/features/city-3d/CityStage.svelte';
	import { cityLitFraction } from '#lib/features/city-lights/cityLitFraction.ts';
	import type { LeaderboardEntry } from '#lib/features/leaderboard/leaderboardEntry.ts';
	import { partyPhaseAt } from '#lib/features/party/partyPhase.ts';
	import BreakingTakeover from '#lib/features/party-mode/BreakingTakeover.svelte';
	import {
		PartyPanelRotation,
		partyPanelLabels,
		partyPanels
	} from '#lib/features/party-mode/partyPanelRotation.ts';
	import {
		BREAKING_TAKEOVER_MS,
		CONTROLS_HIDE_MS,
		PANEL_ROTATION_MS
	} from '#lib/features/party-mode/partyModeTiming.ts';
	import TvAnnouncementPanel from '#lib/features/party-mode/TvAnnouncementPanel.svelte';
	import TvAvatarWallPanel from '#lib/features/party-mode/TvAvatarWallPanel.svelte';
	import TvClockColumn from '#lib/features/party-mode/TvClockColumn.svelte';
	import TvControls from '#lib/features/party-mode/TvControls.svelte';
	import TvCountdownPanel from '#lib/features/party-mode/TvCountdownPanel.svelte';
	import TvLeaderboardPanel from '#lib/features/party-mode/TvLeaderboardPanel.svelte';
	import TvNowNextPanel from '#lib/features/party-mode/TvNowNextPanel.svelte';
	import { followProgram } from '#lib/features/events/followProgram.ts';
	import type { PartyEvent } from '#lib/features/events/partyEvent.ts';
	import { programSnapshot } from '#lib/features/events/programSnapshot.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const rotation = new PartyPanelRotation();
	let panel = $state(rotation.current);
	let panelPosition = $state(rotation.position);
	let leaderboard: LeaderboardEntry[] = $state([]);
	let latest: Announcement | null = $state(null);
	let breaking: Announcement | null = $state(null);
	let areControlsVisible = $state(true);
	let hideControlsTimer: ReturnType<typeof setTimeout> | undefined;

	/** The program, kept current as the Host edits it or moves the party (live ProgramChanged / PartyChanged). */
	let freshEvents: readonly PartyEvent[] | null = $state(null);

	const now = $derived(liveClock.now);
	const party = $derived(liveParty.or(data.party));
	const events = $derived(freshEvents ?? data.events);
	const phase = $derived(partyPhaseAt(now, party));
	const snapshot = $derived(programSnapshot(events, now, party.endsAt));
	const lit = $derived(cityLitFraction(now, party));

	/** The guest list, kept current as people join (live `GuestsChanged`), for the avatar wall. */
	let freshPeople: readonly Participant[] | null = $state(null);
	const people = $derived(freshPeople ?? data.people);
	const peopleInTheRoom = $derived(people.filter(hasJoined));
	const latestAuthor = $derived(
		latest ? (people.find((person) => person.slug === latest?.authorSlug) ?? null) : null
	);

	$effect(() =>
		followGuestList(participantService, (fresh) => (freshPeople = fresh), { refreshNow: false })
	);

	$effect(() => followProgram(eventService, (fresh) => (freshEvents = fresh)));

	// The panels take turns.
	$effect(() => {
		const timer = setInterval(() => {
			rotation.advance();
			panel = rotation.current;
			panelPosition = rotation.position;
		}, PANEL_ROTATION_MS);
		return () => clearInterval(timer);
	});

	// The leaderboard redraws as results come in.
	$effect(() => {
		const refresh = async () => (leaderboard = await leaderboardService.getLeaderboard());
		refresh();
		return gameResultService.onResultsChanged(refresh);
	});

	// New announcements replace the latest one; Breaking ones take over the screen for a moment.
	$effect(() => {
		announcementService.getFeed().then((feed) => (latest = newestAnnouncement(feed)));
		const timers = new Set<ReturnType<typeof setTimeout>>();
		const stop = announcementService.onPosted((announcement) => {
			latest = announcement;
			if (announcement.tag !== 'Breaking') {
				return;
			}
			breaking = announcement;
			const timer = setTimeout(() => {
				if (breaking?.id === announcement.id) {
					breaking = null;
				}
				timers.delete(timer);
			}, BREAKING_TAKEOVER_MS);
			timers.add(timer);
		});
		return () => {
			stop();
			timers.forEach(clearTimeout);
		};
	});

	function showControls() {
		areControlsVisible = true;
		clearTimeout(hideControlsTimer);
		hideControlsTimer = setTimeout(() => (areControlsVisible = false), CONTROLS_HIDE_MS);
	}

	$effect(() => {
		showControls();
		return () => clearTimeout(hideControlsTimer);
	});
</script>

<svelte:head>
	<title>Party Mode · TheChristmasZone</title>
</svelte:head>

<div class="tv" role="presentation" onpointermove={showControls} onpointerdown={showControls}>
	<section class="tv-stage" aria-live="polite" aria-label="Party Mode">
		{#key panel}
			<div class="tv-panel">
				{#if panel === 'NowAndNext'}
					<TvNowNextPanel {phase} {snapshot} />
				{:else if panel === 'Leaderboard'}
					<TvLeaderboardPanel entries={leaderboard} />
				{:else if panel === 'NextEventCountdown'}
					<TvCountdownPanel {snapshot} {now} />
				{:else if panel === 'LatestAnnouncement'}
					<TvAnnouncementPanel announcement={latest} author={latestAuthor} {now} />
				{:else}
					<TvAvatarWallPanel people={peopleInTheRoom} tagline={party.tagline} />
				{/if}
			</div>
		{/key}
		<!-- Which panel is up: a row of lights on a wire, the current one switched on and named. -->
		<ol class="tv-panels" aria-hidden="true">
			{#each partyPanels as name, index (name)}
				<li class="tv-panel-light" class:tv-panel-light--on={index === panelPosition}>
					<span class="tv-panel-dot"></span>
					<span class="tv-panel-name">{partyPanelLabels[name]}</span>
				</li>
			{/each}
		</ol>
	</section>

	<TvClockColumn {now} />

	<div class="tv-city">
		<CityStage
			{party}
			venue={data.venue}
			{people}
			viewerSlug={null}
			isInteractive={false}
			houseLeader={44}
			posterFocus={0.3}
			label="Cebu City at night, {Math.round(lit * 100)}% of its lights on, with the TCZ House on the hill and a tower for each friend who's in"
		/>
	</div>

	{#if breaking}
		{#key breaking.id}
			<BreakingTakeover announcement={breaking} />
		{/key}
	{/if}

	<TvControls visible={areControlsVisible} />
</div>

<style>
	/* The one root size: 1.5% of the width (28.8px on a 1080p TV), capped by the height so a window that isn't 16:9
	   still fits. Everything inside is in em, so text, lights and spacing grow and shrink together.
	   The sky (panels and clock) on top; the city band along the bottom, edge to edge. */
	.tv {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
		grid-template-rows: minmax(0, 1fr) auto;
		column-gap: 2.4em;
		height: 100svh;
		min-height: 32em;
		padding: 1.8em 2.4em 0;
		overflow: hidden;
		background: var(--tcz-sky);
		font-size: max(16px, min(1.5vw, 2.67vh));
	}

	.tv-stage {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
	}

	/* A panel arrives the way a light does: a quick strike, a stutter, then steady. No slide, no blur. */
	.tv-panel {
		flex: 1;
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: 0;
		animation: panel-on 0.8s steps(1, end) both;
	}

	@keyframes panel-on {
		0% {
			opacity: 0;
		}
		18% {
			opacity: 1;
		}
		30% {
			opacity: 0.35;
		}
		46% {
			opacity: 1;
		}
	}

	.tv-panels {
		position: relative;
		display: flex;
		gap: 1.6em;
		margin: 0;
		padding: 0.9em 0 1.1em;
		border-top: 1px solid var(--tcz-edge);
		list-style: none;
	}

	.tv-panel-light {
		display: flex;
		align-items: center;
		gap: 0.5em;
		font-size: 0.8em;
		font-weight: 700;
		color: var(--tcz-text-faint);
		transition: color 0.4s ease;
	}

	.tv-panel-dot {
		width: 0.55em;
		height: 0.55em;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: 50%;
		transition:
			background-color 0.4s ease,
			border-color 0.4s ease;
	}

	/* Only colours change, so the row never re-lays out on the TV's modest hardware. */
	.tv-panel-light--on {
		color: var(--tcz-text);
	}

	.tv-panel-light--on .tv-panel-dot {
		border-color: var(--tcz-city);
		background: var(--tcz-city);
	}

	/* The city: the bottom third of the wall, from edge to edge, in 3D. */
	.tv-city {
		position: relative;
		grid-column: 1 / -1;
		height: 34vh;
		margin: 0 -2.4em;
	}

	/* Narrow screens (someone opened /party on a phone): stack the columns at a normal size. */
	@media (max-width: 900px) {
		.tv {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: none;
			height: auto;
			min-height: 100svh;
			padding: 24px 16px 0;
			font-size: 16px;
		}

		.tv-panel {
			min-height: 56svh;
		}

		.tv-panels {
			flex-wrap: wrap;
			gap: 8px 16px;
		}

		.tv-city {
			height: 200px;
			margin: 32px -16px 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tv-panel {
			animation: none;
		}
	}
</style>
