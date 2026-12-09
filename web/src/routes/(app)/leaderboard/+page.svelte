<!--
	The leaderboard: who leads, the podium of three lit buildings for the top three (ties share a medal),
	then everyone else in order. It redraws the moment the Host records a result.
-->
<script lang="ts">
	import { viewerSession } from '#lib/app/appState.svelte.ts';
	import { gameResultService, leaderboardService } from '#lib/app/services.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Podium from '#lib/components/Podium.svelte';
	import type { LeaderboardEntry } from '#lib/features/leaderboard/leaderboardEntry.ts';
	import { hasAnyPoints, leaderLineFor } from '#lib/features/leaderboard/leaderLine.ts';
	import { leaderboardPodium } from '#lib/features/leaderboard/podium.ts';
	import { SCORING_SUMMARY } from '#lib/features/leaderboard/scoringRule.ts';
	import StandingRow from '#lib/features/leaderboard/StandingRow.svelte';
	import { dateAndTime, ZONE_LABEL, type Instant } from '#lib/shared/time/partyTime.ts';

	let entries: LeaderboardEntry[] = $state([]);
	let lastUpdated: Instant = $state(gameResultService.lastUpdatedAt);
	let isLoaded = $state(false);

	const viewerSlug = $derived(viewerSession.viewer?.slug ?? null);

	$effect(() => {
		const refresh = async () => {
			entries = await leaderboardService.getLeaderboard();
			lastUpdated = gameResultService.lastUpdatedAt;
			isLoaded = true;
		};
		refresh();
		return gameResultService.onResultsChanged(refresh);
	});
</script>

<svelte:head>
	<title>Leaderboard · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<PageHeader signpost={isLoaded ? leaderLineFor(entries) : 'Points so far'} title="Leaderboard">
		{SCORING_SUMMARY}
	</PageHeader>

	{#if isLoaded && !hasAnyPoints(entries)}
		<p class="empty-line">
			No points yet. The buildings light up as soon as the first game is scored.
		</p>
	{:else if isLoaded}
		<Podium label="Top three" steps={leaderboardPodium(entries, viewerSlug)} />

		<section class="chapter standings-chapter" aria-labelledby="standings-title">
			<h2 id="standings-title" class="chapter-title">The rest of the field</h2>
			<ol class="hairline-list">
				{#each entries.slice(3) as entry (entry.participant.slug)}
					<li><StandingRow {entry} isYou={entry.participant.slug === viewerSlug} /></li>
				{/each}
			</ol>
			<p class="updated-line data">Last updated {dateAndTime(lastUpdated)} {ZONE_LABEL}</p>
		</section>
	{/if}
</div>

<style>
	.standings-chapter {
		margin-top: clamp(56px, 9vw, 96px);
	}

	.updated-line {
		margin: 24px 0 0;
		padding-top: 14px;
		border-top: 1px solid var(--tcz-edge);
		font-size: 0.8rem;
		color: var(--tcz-text-faint);
	}
</style>
