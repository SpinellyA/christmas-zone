<!--
	One event: when and where, who hosts it, the plan, the rules (numbered, they really are a sequence), what to bring,
	the teams, the bracket for a tournament, and the podium once it's played. It follows the Host's edits, the podium
	and the bracket live.
-->
<script lang="ts">
	import { liveClock, liveParty, viewerSession } from '#lib/app/appState.svelte.ts';
	import { eventService } from '#lib/app/services.ts';
	import Badge from '#lib/components/Badge.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import Podium from '#lib/components/Podium.svelte';
	import BracketView from '#lib/features/events/BracketView.svelte';
	import { formatSentence, scoringSentence, stateWordFor } from '#lib/features/events/eventLabels.ts';
	import { durationLabel } from '#lib/features/events/eventTime.ts';
	import { eventTypeInfo } from '#lib/features/events/eventType.ts';
	import type { PartyEvent } from '#lib/features/events/partyEvent.ts';
	import { eventStateOf, programSnapshot } from '#lib/features/events/programSnapshot.ts';
	import { gamePodium } from '#lib/features/leaderboard/podium.ts';
	import { time, ZONE_LABEL } from '#lib/shared/time/partyTime.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let fresh = $state<{ event: PartyEvent | null } | null>(null);
	let siblings: readonly PartyEvent[] = $state([]);

	const event = $derived(fresh ? fresh.event : data.event);
	const party = $derived(liveParty.or(data.party));
	const viewerSlug = $derived(viewerSession.viewer?.slug ?? null);
	const eventState = $derived(
		event ? eventStateOf(event, programSnapshot(siblings.length > 0 ? siblings : [event], liveClock.now, party.endsAt)) : 'Later'
	);
	const host = $derived(event?.hostSlug ? (data.people.get(event.hostSlug) ?? null) : null);
	const badgeTone = $derived(eventState === 'Now' ? 'live' : eventState === 'Next' ? 'next' : eventState === 'Done' ? 'done' : 'default');

	$effect(() => {
		const slug = data.slug;
		const refresh = async () => {
			try {
				const [one, all] = await Promise.all([eventService.getEvent(slug), eventService.getEvents()]);
				fresh = { event: one };
				siblings = all;
			} catch {
				// Keep what's showing.
			}
		};
		refresh();
		return eventService.onChanged(refresh);
	});
</script>

<svelte:head>
	<title>{event?.title ?? 'Event'} · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<a href="/program" class="link-row back-link"><Icon name="arrow-left" /> The running order</a>

	{#if !event}
		<h1 class="event-title" tabindex="-1">That isn't on the program.</h1>
		<p class="event-lede">It may have been moved or taken off. The running order has everything that's on.</p>
	{:else}
		{@const info = eventTypeInfo(event.type)}
		<header class="event-header">
			<h1 class="event-title" tabindex="-1">{event.title}</h1>
			<p class="event-when">
				<Badge tone={badgeTone}>{stateWordFor(event, eventState)}</Badge>
				<span class="event-time data">
					{time(event.startsAt)} to {time(event.endsAt)}
					{ZONE_LABEL}
				</span>
			</p>
			{#if event.agenda}
				<p class="event-lede">{event.agenda}</p>
			{/if}
		</header>

		<dl class="credits event-facts">
			<div>
				<dt>What it is</dt>
				<dd class="event-kind"><Icon name={info.icon} size={20} /> {info.label}</dd>
			</div>
			<div>
				<dt>How long</dt>
				<dd class="data">{durationLabel(event.durationMinutes)}</dd>
			</div>
			{#if event.where}
				<div>
					<dt>Where</dt>
					<dd>{event.where}</dd>
				</div>
			{/if}
			{#if host}
				<div>
					<dt>{event.type === 'Game' || event.type === 'Tournament' ? 'Run by' : 'Hosted by'}</dt>
					<dd>
						<a href="/participants/{host.slug}" class="event-host" class:is-yours={host.slug === viewerSlug}>
							<PersonAvatar person={host} size="28px" />
							{host.tag}
						</a>
					</dd>
				</div>
			{/if}
			{#if event.type === 'Game' || event.type === 'Tournament'}
				<div>
					<dt>Format</dt>
					<dd>{formatSentence(event)}</dd>
				</div>
				<div>
					<dt>Scoring</dt>
					<dd>{scoringSentence(event)}</dd>
				</div>
			{/if}
			{#if event.whatToBring}
				<div class="event-bring">
					<dt>What to bring</dt>
					<dd>{event.whatToBring}</dd>
				</div>
			{/if}
		</dl>

		{#if event.rules.length > 0}
			<section class="chapter chapter--split" aria-labelledby="rules-title">
				<h2 id="rules-title" class="chapter-title">
					{event.type === 'GiftExchange' ? 'How it goes' : 'How to play'}
				</h2>
				<ol class="hairline-list rules">
					{#each event.rules as rule, index (index)}
						<li>{rule}</li>
					{/each}
				</ol>
			</section>
		{/if}

		{#if event.teams.length > 0}
			<section class="chapter chapter--split" aria-labelledby="teams-title">
				<h2 id="teams-title" class="chapter-title">Teams</h2>
				<ul class="hairline-list">
					{#each event.teams as team (team.name)}
						<li class="team">
							<span class="row-title">{team.name}</span>
							<span class="team-members">
								{#each team.memberSlugs as slug (slug)}
									{@const member = data.people.get(slug)}
									{#if member}
										<a
											href="/participants/{member.slug}"
											class="team-member"
											class:is-yours={member.slug === viewerSlug}
										>
											<PersonAvatar person={member} size="30px" />
											{member.tag}
										</a>
									{/if}
								{/each}
							</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if event.scoring === 'Tournament'}
			<section class="chapter" aria-labelledby="bracket-title">
				<h2 id="bracket-title" class="chapter-title">The bracket</h2>
				{#if event.bracket}
					<p class="chapter-lede">
						{event.bracket.entrantSlugs.length} players, knockout. Lose once and you're out; the champion
						takes 5 points.
					</p>
					<BracketView bracket={event.bracket} people={data.people} {viewerSlug} />
				{:else}
					<p class="empty-line">The bracket goes up once the Host picks who's playing.</p>
				{/if}
			</section>
		{/if}

		{#if event.scoring !== 'None'}
			<section class="chapter" aria-labelledby="results-title">
				<h2 id="results-title" class="chapter-title">Results</h2>
				{#if event.results}
					<div class="results-podium">
						<Podium label="Podium" steps={gamePodium(event.results.placements, data.people, viewerSlug)} />
					</div>
				{:else if event.scoring === 'Tournament'}
					<p class="empty-line">The podium writes itself when the final is decided.</p>
				{:else}
					<p class="empty-line">Not played yet. The podium lands here as soon as it's recorded.</p>
				{/if}
			</section>
		{/if}
	{/if}
</div>

<style>
	.back-link {
		margin-bottom: clamp(24px, 5vw, 40px);
	}

	.event-header {
		margin-bottom: clamp(32px, 6vw, 56px);
	}

	.event-title {
		margin: 0;
		font-size: clamp(2.6rem, 9vw, 4.8rem);
		font-weight: 800;
		line-height: 0.95;
		letter-spacing: -0.03em;
	}

	.event-lede {
		margin: 20px 0 0;
		max-width: 52ch;
		font-size: clamp(1.05rem, 3vw, 1.25rem);
		line-height: 1.55;
		color: var(--tcz-text-soft);
	}

	/* The status light, then the time on a hairline leader, under the title. */
	.event-when {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 16px;
		margin: 18px 0 0;
	}

	.event-time {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		font-size: 0.9rem;
		color: var(--tcz-text-soft);
	}

	.event-time::before {
		content: '';
		width: 24px;
		height: 1px;
		background: var(--tcz-slate-bright);
	}

	.event-facts {
		--credit-columns: 3;
	}

	.event-facts dd {
		font-size: clamp(1.05rem, 3vw, 1.25rem);
	}

	.event-kind {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.event-kind :global(.icon) {
		color: var(--tcz-text-soft);
	}

	.event-host {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		text-decoration: none;
	}

	.event-host:hover {
		text-decoration: underline;
	}

	.event-host.is-yours {
		color: var(--tcz-sodium);
	}

	/* "What to bring" can be a sentence: it takes the whole row. */
	.event-bring {
		grid-column: 1 / -1;
	}

	/* One fact per row on small phones. */
	@media (max-width: 479px) {
		.event-facts {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	/* The rules really are a sequence, so they keep their numbers, set like distances on a road sign. */
	.rules {
		counter-reset: rule;
	}

	.rules li {
		display: grid;
		grid-template-columns: 2.4rem minmax(0, 1fr);
		gap: 12px;
		padding: 16px 0;
		font-size: 1.08rem;
		line-height: 1.55;
		color: var(--tcz-text);
		counter-increment: rule;
	}

	.rules li:first-child {
		padding-top: 0;
	}

	.rules li::before {
		content: counter(rule, decimal-leading-zero);
		padding-top: 0.15em;
		font-family: var(--tcz-font-data);
		font-size: 0.95rem;
		line-height: 1.5;
		color: var(--tcz-text-faint);
	}

	.team {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 16px 0;
	}

	.team:first-child {
		padding-top: 0;
	}

	.team-members {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 18px;
	}

	.team-member {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-weight: 700;
		color: var(--tcz-text-soft);
		text-decoration: none;
	}

	.team-member:hover {
		color: var(--tcz-text);
		text-decoration: underline;
	}

	.team-member.is-yours {
		color: var(--tcz-sodium);
	}

	.results-podium {
		padding-top: 12px;
	}
</style>
