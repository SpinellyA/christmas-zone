<!--
	The landing page: public, so friends can share it. The night view first (name, date, countdown, the city),
	then the 3D city with the crew who live in it, your Secret Santa nudge (signed in), the running order, the venue,
	and a closing line. The party's dates and program are read live, so when the Host moves the party the countdown,
	the city's build and "The night" follow straight away.
-->
<script lang="ts">
	import { liveClock, liveParty, viewerSession } from '#lib/app/appState.svelte.ts';
	import { eventService, isUsingApi, participantService } from '#lib/app/services.ts';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import { followProgram } from '#lib/features/events/followProgram.ts';
	import type { PartyEvent } from '#lib/features/events/partyEvent.ts';
	import { followGuestList } from '#lib/features/participants/followGuestList.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import { cityLitFraction } from '#lib/features/city-lights/cityLitFraction.ts';
	import BusayCity from '#lib/features/home/BusayCity.svelte';
	import ClosingCall from '#lib/features/home/ClosingCall.svelte';
	import HomeHero from '#lib/features/home/HomeHero.svelte';
	import LandingArrival from '#lib/features/home/LandingArrival.svelte';
	import { landingDescription } from '#lib/features/home/landingMeta.ts';
	import { lineupMomentsFrom } from '#lib/features/home/lineupMoments.ts';
	import LineupTeaser from '#lib/features/home/LineupTeaser.svelte';
	import VenueSpotlight from '#lib/features/home/VenueSpotlight.svelte';
	import YourQuickCard from '#lib/features/home/YourQuickCard.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	/** The guest list and program as they are now: prerendered at build time, read again in the browser with the API. */
	let freshPeople: readonly Participant[] | null = $state(null);
	let freshEvents: readonly PartyEvent[] | null = $state(null);

	const party = $derived(liveParty.or(data.party));
	const events = $derived(freshEvents ?? data.events);
	const lineup = $derived(lineupMomentsFrom(events));
	const isSignedIn = $derived(viewerSession.viewer !== null);
	const lit = $derived(cityLitFraction(liveClock.now, party));

	$effect(() =>
		followGuestList(participantService, (people) => (freshPeople = people), {
			refreshNow: isUsingApi
		})
	);
	$effect(() =>
		followProgram(eventService, (fresh) => (freshEvents = fresh), { refreshNow: isUsingApi })
	);
</script>

<PageMeta title={data.party.name} description={landingDescription(data.party, data.venue.name)} />

<LandingArrival>
	{#snippet children(cityGate)}
		<HomeHero {party} venue={data.venue} {events} {isSignedIn} />
		<BusayCity
			{party}
			venue={data.venue}
			people={freshPeople ?? data.people}
			viewerSlug={viewerSession.viewer?.slug ?? null}
			{lit}
			arrivalGate={cityGate}
		/>
	{/snippet}
</LandingArrival>
<YourQuickCard {party} />
<LineupTeaser moments={lineup} partyEndsAt={party.endsAt} {isSignedIn} />
<VenueSpotlight venue={data.venue} {party} dressCode={data.dressCode} {lit} {isSignedIn} />
<ClosingCall {party} {lit} {isSignedIn} />
