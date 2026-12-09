<!-- Where the party is (the house on the Busay ridge, the city below), how to get there, and how everyone gets home. -->
<script lang="ts">
	import { liveClock, liveParty, toasts } from '#lib/app/appState.svelte.ts';
	import Button from '#lib/components/Button.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { cityLitFraction } from '#lib/features/city-lights/cityLitFraction.ts';
	import { venueArea } from '#lib/features/home/heroLines.ts';
	import OverlookDiagram from '#lib/features/home/OverlookDiagram.svelte';
	import DirectionRow from '#lib/features/location/DirectionRow.svelte';
	import { mapsUrlOf } from '#lib/features/location/venue.ts';
	import { copyText } from '#lib/shared/browser/copyText.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const venue = $derived(data.venue);
	const lit = $derived(cityLitFraction(liveClock.now, liveParty.or(data.party)));

	async function copyAddress() {
		if (await copyText(venue.address)) {
			toasts.show('Address copied.', 'success');
		} else {
			toasts.show("Couldn't copy. Press and hold the address to copy it instead.", 'warning');
		}
	}
</script>

<svelte:head>
	<title>Location · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<div class="location-top">
		<div>
			<PageHeader signpost="Getting there" title={venue.name} />
			<p class="location-address">{venue.address}</p>
			<div class="location-actions">
				<Button startIcon="copy" onclick={copyAddress}>Copy address</Button>
				<Button variant="outlined" startIcon="map" href={mapsUrlOf(venue)} external>
					Open in Maps
				</Button>
			</div>
		</div>
		<div class="location-view">
			<OverlookDiagram area={venueArea(venue)} {lit} />
		</div>
	</div>

	<section class="chapter chapter--split" aria-labelledby="directions">
		<h2 id="directions" class="chapter-title">How to get here</h2>
		<div>
			<ul class="hairline-list">
				<DirectionRow icon="car" title="By car" text={venue.parking} />
				<DirectionRow icon="taxi" title="By ride-hailing" text={venue.rideHailing} />
				<DirectionRow icon="bus" title="By commute" text={venue.commute} />
				<DirectionRow icon="door" title="When you arrive" text={venue.arrival} />
			</ul>
			<p class="location-note">
				Some of these details are placeholders until the Host confirms them.
			</p>
		</div>
	</section>

	<section class="chapter chapter--split" aria-labelledby="going-home">
		<h2 id="going-home" class="chapter-title">Getting home</h2>
		<div>
			<ul class="hairline-list">
				<DirectionRow icon="moon" title="Going home" text={venue.goingHome} />
				<DirectionRow icon="message" title="Need a ride?" text={venue.needARide} />
			</ul>
			<p class="location-contact">Questions on the day? {venue.hostContact}.</p>
		</div>
	</section>
</div>

<style>
	/* Phones: the name, the address and the buttons, then the view. Desktop: the view beside them. */
	.location-top {
		display: grid;
		gap: 40px;
	}

	@media (min-width: 960px) {
		.location-top {
			grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
			align-items: end;
			gap: 64px;
		}
	}

	/* The header's own bottom space is for a lede; here the address follows straight on. */
	.location-top :global(.page-header) {
		margin-bottom: 0;
	}

	.location-address {
		margin: 20px 0 0;
		max-width: 34ch;
		font-size: clamp(0.95rem, 2.6vw, 1.05rem);
		line-height: 1.5;
		color: var(--tcz-sodium);
	}

	.location-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 16px;
		margin-top: 28px;
	}

	.location-view {
		padding-top: 12px;
		border-top: 1px solid var(--tcz-edge);
	}

	.location-note {
		margin: 18px 0 0;
		font-size: 0.85rem;
		color: var(--tcz-text-faint);
	}

	.location-contact {
		margin: 28px 0 0;
		padding-top: 18px;
		border-top: 1px solid var(--tcz-edge);
		font-size: 1.15rem;
		font-weight: 700;
		color: var(--tcz-text);
	}
</style>
