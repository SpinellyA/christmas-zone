<!-- Where it happens: the real place, up in Busay. Gate, parking and ride details stay on the guests-only Location page. -->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import { mapsUrlOf, type VenueBasics } from '#lib/features/location/venue.ts';
	import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
	import { time } from '#lib/shared/time/partyTime.ts';
	import { venueArea } from './heroLines.ts';
	import OverlookDiagram from './OverlookDiagram.svelte';

	interface Props {
		venue: VenueBasics;
		party: PartyDetails;
		dressCode: string | null;
		lit: number;
		isSignedIn: boolean;
	}

	let { venue, party, dressCode, lit, isSignedIn }: Props = $props();
</script>

<section class="landing-section venue" aria-labelledby="venue-title">
	<div class="landing-wrap venue-layout">
		<div class="venue-text">
			<h2 id="venue-title" class="venue-name">{venue.name}</h2>
			<p class="venue-address">{venue.address}</p>
			<p class="venue-lede">
				Up in the hills of {venueArea(venue)}, with the whole of Cebu City lit up below. Come for the
				party, stay for the view.
			</p>
			<div class="venue-actions">
				<Button href={mapsUrlOf(venue)} external variant="outlined" startIcon="map-pin">
					Open in Maps
				</Button>
				{#if isSignedIn}
					<a href="/location" class="link-row">
						Directions and parking <Icon name="arrow-right" />
					</a>
				{/if}
			</div>
		</div>

		<div class="venue-side">
			<OverlookDiagram area={venueArea(venue)} {lit} />
			<dl class="venue-facts">
				<div>
					<dt>Doors</dt>
					<dd class="data">{time(party.startsAt)}</dd>
				</div>
				<div>
					<dt>Wraps up</dt>
					<dd>
						<span class="data">{time(party.endsAt)}</span>
						<span class="venue-fact-note">at the latest</span>
					</dd>
				</div>
				{#if dressCode}
					<div class="venue-fact--wide">
						<dt>Dress code</dt>
						<dd>{dressCode}</dd>
					</div>
				{/if}
			</dl>
		</div>
	</div>
</section>

<style>
	.venue {
		border-top: 1px solid var(--tcz-edge);
	}

	.venue-layout {
		display: grid;
		gap: 48px;
	}

	@media (min-width: 960px) {
		.venue-layout {
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
			align-items: center;
			gap: 72px;
		}
	}

	.venue-name {
		margin: 0;
		font-size: clamp(2.8rem, 10vw, 5.6rem);
		font-weight: 800;
		line-height: 0.92;
		letter-spacing: -0.035em;
	}

	.venue-address {
		margin: 16px 0 0;
		font-size: clamp(0.95rem, 2.6vw, 1.05rem);
		color: var(--tcz-sodium);
	}

	.venue-lede {
		margin: 20px 0 0;
		max-width: 36ch;
		font-size: clamp(1.05rem, 3vw, 1.25rem);
		line-height: 1.55;
		color: var(--tcz-text-soft);
	}

	.venue-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px 24px;
		margin-top: 28px;
	}

	.venue-facts {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20px 32px;
		margin: 28px 0 0;
		padding-top: 20px;
		border-top: 1px solid var(--tcz-edge);
	}

	.venue-fact--wide {
		grid-column: 1 / -1;
	}

	.venue-facts dt {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.venue-facts dd {
		margin: 4px 0 0;
		font-size: clamp(1.15rem, 3.4vw, 1.45rem);
		font-weight: 700;
		line-height: 1.25;
	}

	/* The time stays one mono unit; the words after it sit on their own line, so the two never run together. */
	.venue-fact-note {
		display: block;
		margin-top: 2px;
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--tcz-text-soft);
	}
</style>
