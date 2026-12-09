<!--
	The running order as a string of lights on one hairline wire, the same grammar as "The night" on the landing page:
	times in a fixed column, a light on the wire, then the event. A light is on once the night has reached it; the
	event on now is the big sodium light with its title in sodium and its live word ("Playing now"), and the next one
	is a hollow ring marked "Up next". Each event says what kind it is with its own drawn mark, and played events
	show their podium as small lights in the winners' colours.
-->
<script lang="ts">
	import Badge from '#lib/components/Badge.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import { isoInManila, time } from '#lib/shared/time/partyTime.ts';
	import { eventMetaLine, liveWordFor } from './eventLabels.ts';
	import { eventTypeInfo } from './eventType.ts';
	import type { PartyEvent } from './partyEvent.ts';
	import { countDone, eventStateOf, type ProgramSnapshot } from './programSnapshot.ts';

	interface Props {
		events: readonly PartyEvent[];
		snapshot: ProgramSnapshot;
		people: ReadonlyMap<string, Participant>;
	}

	/** Below this many finished rows, "now" is already in view and the jump link would only be noise. */
	const DONE_ROWS_BEFORE_JUMP = 3;

	let { events, snapshot, people }: Props = $props();

	const doneCount = $derived(countDone(events, snapshot));
</script>

{#if snapshot.current && doneCount >= DONE_ROWS_BEFORE_JUMP}
	<a class="link-row jump-now" href="#on-now">
		Skip the {doneCount} done, jump to {snapshot.current.title}
		<Icon name="chevron-down" size={18} />
	</a>
{/if}

<ol class="running-order">
	{#each events as event (event.slug)}
		{@const state = eventStateOf(event, snapshot)}
		{@const info = eventTypeInfo(event.type)}
		{@const podium = [...(event.results?.placements ?? [])].sort((a, b) => a.place - b.place)}
		<li
			class="order-row order-row--{state.toLowerCase()}"
			id={state === 'Now' ? 'on-now' : undefined}
			aria-current={state === 'Now' ? 'time' : undefined}
		>
			<time class="order-time data" datetime={isoInManila(event.startsAt)}>
				{time(event.startsAt)}
			</time>
			<span class="order-light" aria-hidden="true"></span>
			<div class="order-text">
				{#if state === 'Done'}
					<span class="visually-hidden">(done)</span>
				{/if}
				<a href="/program/{event.slug}" class="row-title order-title">{event.title}</a>
				<p class="row-meta order-meta">
					<span class="order-kind"><Icon name={info.icon} size={16} />{eventMetaLine(event)}</span>
					{#if event.where}<span class="order-where">{event.where}</span>{/if}
				</p>
				<!-- The live word and "Up next" sit under the title: no label above it. -->
				{#if state === 'Now'}
					<span class="order-badge"><Badge tone="live">{liveWordFor(event)}</Badge></span>
				{:else if state === 'Next'}
					<span class="order-badge"><Badge tone="next">Up next</Badge></span>
				{/if}
				{#if podium.length > 0}
					<span class="order-podium" aria-label="Podium">
						{#each podium as placement (placement.place)}
							<span class="mini-place">
								<span class="mini-medal mini-medal--{placement.place} data">{placement.place}</span>
								<span class="mini-avatars">
									{#each placement.participantSlugs as slug (slug)}
										{@const person = people.get(slug)}
										{#if person}<PersonAvatar {person} size="22px" />{/if}
									{/each}
								</span>
							</span>
						{/each}
					</span>
				{/if}
			</div>
		</li>
	{/each}
</ol>

<style>
	.running-order {
		--time-column: 5.2rem;
		--column-gap: 14px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	@media (min-width: 640px) {
		.running-order {
			--time-column: 6.4rem;
			--column-gap: 22px;
		}
	}

	/* Mid-party on a phone, "now" sits below a stack of finished rows; this skips straight to it. */
	.jump-now {
		min-height: 44px;
		margin-bottom: 6px;
	}

	/* Time | light on the wire | the event. */
	.order-row {
		position: relative;
		display: grid;
		grid-template-columns: var(--time-column) 14px minmax(0, 1fr);
		gap: var(--column-gap);
		align-items: baseline;
		padding: 18px 0;
	}

	@media (min-width: 640px) {
		.order-row {
			padding: 22px 0;
		}
	}

	/* The wire the lights hang on, running the length of the list. */
	.order-row::before {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		left: calc(var(--time-column) + var(--column-gap) + 6.5px);
		width: 1px;
		background: var(--tcz-edge);
	}

	.order-row:first-child::before {
		top: 30px;
	}

	.order-row:last-child::before {
		bottom: calc(100% - 30px);
	}

	.order-time {
		font-size: 0.92rem;
		color: var(--tcz-text-soft);
		white-space: nowrap;
	}

	/* Not reached yet: a dark ring on the wire. */
	.order-light {
		position: relative;
		justify-self: center;
		align-self: start;
		width: 9px;
		height: 9px;
		margin-top: 0.45em;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: 50%;
		background: var(--tcz-sky);
	}

	.order-text {
		min-width: 0;
	}

	.order-badge {
		display: block;
		margin-top: 8px;
	}

	.order-title {
		width: fit-content;
		text-decoration: underline;
		text-decoration-color: var(--tcz-edge);
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
		transition: text-decoration-color 0.2s;
	}

	.order-title:hover,
	.order-title:focus-visible {
		text-decoration-color: var(--tcz-city);
	}

	.order-meta {
		display: flex;
		flex-wrap: wrap;
		gap: 2px 14px;
		margin: 8px 0 0;
		max-width: 60ch;
	}

	/* The event's kind: its drawn mark, then the words. */
	.order-kind {
		display: inline-flex;
		align-items: center;
		gap: 7px;
	}

	.order-kind :global(.icon) {
		flex: none;
		color: var(--tcz-text-faint);
	}

	/* Where, on a short hairline leader after the kind. */
	.order-where {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		color: var(--tcz-text-faint);
	}

	.order-where::before {
		content: '';
		width: 12px;
		height: 1px;
		background: var(--tcz-slate-bright);
	}

	.order-podium {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 18px;
		margin-top: 12px;
	}

	.mini-place {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}

	.mini-avatars {
		display: inline-flex;
	}

	/* Pair and team lights overlap a little, like a cluster of houses. */
	.mini-avatars > :global(* + *) {
		margin-left: -6px;
	}

	/* A list of events has several 1sts, so 1st here is city-white: sodium stays for what's live and the big podiums. */
	.mini-medal {
		font-size: 0.9rem;
		font-weight: 600;
	}

	.mini-medal--1 {
		color: var(--tcz-text);
	}

	.mini-medal--2 {
		color: var(--tcz-text-soft);
	}

	.mini-medal--3 {
		color: var(--tcz-dim-blue);
	}

	/* Done: the light is on, and the words step back so the eye skips to what's left. */
	.order-row--done .order-light {
		border-color: var(--tcz-led);
		background: var(--tcz-led);
	}

	.order-row--done .order-time,
	.order-row--done .order-title,
	.order-row--done .order-meta {
		opacity: 0.55;
	}

	/* Next: a city-white ring, waiting to switch on. */
	.order-row--next .order-light {
		border-color: var(--tcz-city);
	}

	/* Now: the big sodium light on the wire. */
	.order-row--now .order-light {
		width: 13px;
		height: 13px;
		margin-top: 0.3em;
		border-color: var(--tcz-sodium);
		background: var(--tcz-sodium);
	}

	.order-row--now .order-time,
	.order-row--now .order-title {
		color: var(--tcz-sodium);
	}
</style>
