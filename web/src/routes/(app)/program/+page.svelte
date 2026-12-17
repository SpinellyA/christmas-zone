<!--
	The program: the night's events in running order. "Now" and "next" follow the party clock; podiums appear as the
	Host records them, and everything moves along live when the Host edits an event or moves the party.
-->
<script lang="ts">
	import { liveClock, liveParty } from '#lib/app/appState.svelte.ts';
	import { eventService } from '#lib/app/services.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import EventTimeline from '#lib/features/events/EventTimeline.svelte';
	import { followProgram } from '#lib/features/events/followProgram.ts';
	import type { PartyEvent } from '#lib/features/events/partyEvent.ts';
	import { programSnapshot } from '#lib/features/events/programSnapshot.ts';
	import { shortDate, weekday, ZONE_LABEL } from '#lib/shared/time/partyTime.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let freshEvents: readonly PartyEvent[] | null = $state(null);

	const party = $derived(liveParty.or(data.party));
	const events = $derived(freshEvents ?? data.events);
	const snapshot = $derived(programSnapshot(events, liveClock.now, party.endsAt));
	const signpost = $derived(
		`${weekday(party.startsAt)}, ${shortDate(party.startsAt)}. All times ${ZONE_LABEL}`
	);

	$effect(() => followProgram(eventService, (fresh) => (freshEvents = fresh)));
</script>

<svelte:head>
	<title>Program · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<PageHeader {signpost} title="The running order">
		What's on and when. Tap anything for its plan, its rules and its winners. "Now" follows the party
		clock.
	</PageHeader>

	{#if events.length === 0}
		<p class="empty-line">The Host hasn't put anything on the program yet.</p>
	{:else}
		<EventTimeline {events} {snapshot} people={data.people} />
	{/if}

	<p class="program-ideas">Missing something? <a href="/ideas">Add it to the activity ideas</a>.</p>
</div>

<style>
	.program-ideas {
		margin: 40px 0 0;
		color: var(--tcz-text-soft);
	}
</style>
