<!--
	The city below the hero's sky, and the crew who live in it. The 3D city sits at the bottom of the first view, with
	the build-time scrubber under it, then pins under the top bar while the crew list scrolls up beneath it, so
	pointing at a name always shows its light, and picking one flies the city in to it with their card at the side.
	When the list has passed, the city lets go and scrolls away with it.
-->
<script lang="ts">
	import { canReadPrivateData, leaderboardService } from '#lib/app/services.ts';
	import BuildScrubber from '#lib/features/city-3d/BuildScrubber.svelte';
	import type { CityArrivalGate } from '#lib/features/city-3d/cityArrivalGate.ts';
	import CityStage from '#lib/features/city-3d/CityStage.svelte';
	import type { VenueBasics } from '#lib/features/location/venue.ts';
	import type { LeaderboardEntry } from '#lib/features/leaderboard/leaderboardEntry.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
	import type { Instant } from '#lib/shared/time/partyTime.ts';
	import CrewRoster from './CrewRoster.svelte';

	interface Props {
		party: PartyDetails;
		venue: VenueBasics;
		people: readonly Participant[];
		viewerSlug: string | null;
		lit: number;
		/** The landing page's arrival hands over to the city's build through this. */
		arrivalGate?: CityArrivalGate | null;
	}

	let { party, venue, people, viewerSlug, lit, arrivalGate = null }: Props = $props();

	let highlighted: string | null = $state(null);
	let scrubbedAt: Instant | null = $state(null);
	let stage: CityStage | undefined = $state();
	const joinedCount = $derived(people.filter((person) => person.status === 'Joined').length);

	/** Points and ranks on the cards, only for visitors who may read the leaderboard (a public visitor isn't sent to sign in). */
	async function loadStandings(): Promise<readonly LeaderboardEntry[] | null> {
		return canReadPrivateData() ? leaderboardService.getLeaderboard() : null;
	}
</script>

<section class="busay" aria-labelledby="crew-title">
	<div class="busay-stage">
		<div class="busay-city" data-arrival-part="city">
			<CityStage
				bind:this={stage}
				{arrivalGate}
				{party}
				{venue}
				{people}
				{viewerSlug}
				{highlighted}
				{scrubbedAt}
				{loadStandings}
				label="Cebu City at night from the hills of Busay, {Math.round(lit * 100)}% of its lights on, with the TCZ House on the hill and a light for each of the {joinedCount} friends who are in"
			/>
		</div>
		<div class="busay-scrubber">
			<BuildScrubber {party} bind:scrubbedAt />
		</div>
	</div>
	<CrewRoster
		{people}
		{viewerSlug}
		{highlighted}
		onhighlight={(slug) => (highlighted = slug)}
		onopen={(slug, from) => stage?.focusOn(slug, from)}
	/>
</section>

<style>
	.busay {
		position: relative;
	}

	/* The city and its scrubber: full-bleed, pinned under the top bar while the crew list scrolls beneath it. */
	.busay-stage {
		position: sticky;
		top: var(--tcz-top-bar);
		z-index: 3;
		display: flex;
		flex-direction: column;
		height: var(--tcz-city-stage);
		border-bottom: 1px solid var(--tcz-edge);
		background: var(--tcz-sky);
	}

	.busay-city {
		flex: 1;
		min-height: 0;
	}

	.busay-scrubber {
		flex: none;
		height: 64px;
	}

	/* Phones: a shorter leader, so the House's label stays inside the band; the scrubber stacks its reading. */
	@media (max-width: 759px) {
		.busay-stage {
			--house-leader: 34px;
		}

		.busay-scrubber {
			height: 70px;
		}
	}
</style>
