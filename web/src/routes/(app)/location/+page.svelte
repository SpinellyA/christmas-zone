<!-- Where the party is (with the landmark to look for) and how to get there. -->
<script lang="ts">
	import { toasts } from '#lib/app/appState.svelte.ts';
	import Button from '#lib/components/Button.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import DirectionRow from '#lib/features/location/DirectionRow.svelte';
	import LandmarkPhoto from '#lib/features/location/LandmarkPhoto.svelte';
	import { JEEP_STOP_URL, mapsUrlOf } from '#lib/features/location/venue.ts';
	import { copyText } from '#lib/shared/browser/copyText.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const venue = $derived(data.venue);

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
				<Button
					variant="outlined"
					startIcon="map"
					href={venue.houseMapUrl ?? mapsUrlOf(venue)}
					external
				>
					{venue.houseMapUrl ? 'Find the house in Maps' : 'Open in Maps'}
				</Button>
			</div>
		</div>
		<div class="location-view">
			<LandmarkPhoto />
		</div>
	</div>

	<section class="chapter chapter--split" aria-labelledby="directions">
		<h2 id="directions" class="chapter-title">How to get here</h2>
		<div>
			<ol class="hairline-list location-steps">
				<DirectionRow icon="bus" title="Ride a Plaza Housing jeep">
					Take the 04I or 04H, or any jeep that goes to “Plaza Housing”.
				</DirectionRow>
				<DirectionRow icon="map-pin" title="Stay on to the end">
					Get off at the furthest it goes, usually around
					<a href={JEEP_STOP_URL} target="_blank" rel="noopener noreferrer">
						Angel's Burger / Busay Birthing Center
					</a>.
				</DirectionRow>
				<DirectionRow icon="house" title="Walk to the house">
					It's on foot from there. <strong>
						Be careful and keep to the safe side of the road:
					</strong>
					there's barely any sidewalk.
				</DirectionRow>
			</ol>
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

	.location-steps strong {
		color: var(--tcz-text);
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
