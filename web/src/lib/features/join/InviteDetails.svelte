<!--
	The important stuff on the invite page, in the landing page's words: when, where, what to wear, what to bring,
	and the countdown. Key facts run as "credits" under one hairline, never in boxes.
-->
<script lang="ts">
	import Icon from '#lib/components/icons/Icon.svelte';
	import NightCountdown from '#lib/components/NightCountdown.svelte';
	import { venueArea } from '#lib/features/home/heroLines.ts';
	import { mapsUrlOf, type VenueBasics } from '#lib/features/location/venue.ts';
	import { countdownDayLabel, countdownUntil } from '#lib/features/party/countdown.ts';
	import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
	import { dayAndDate, time, type Instant } from '#lib/shared/time/partyTime.ts';
	import { whatToBring } from './whatToBring.ts';

	interface Props {
		party: PartyDetails;
		venue: VenueBasics;
		dressCode: string | null;
		now: Instant;
	}

	let { party, venue, dressCode, now }: Props = $props();

	const countdown = $derived(countdownUntil(now, party.startsAt));
	const countdownLabel = $derived(
		countdown.isUnderADay ? countdownDayLabel(now, party.startsAt) : 'Doors open in'
	);
</script>

<section class="details" aria-labelledby="details-title">
	<h2 id="details-title" class="details-title">The night</h2>
	<p class="details-lede">
		Up in the hills of {venueArea(venue)}, with the whole of Cebu City lit up below. Come for the
		party, stay for the view.
	</p>

	<dl class="details-credits">
		<div>
			<dt>When</dt>
			<dd>
				{dayAndDate(party.startsAt)}
				<span class="details-sub">Doors at <span class="data">{time(party.startsAt)}</span>, until late</span>
			</dd>
		</div>
		<div>
			<dt>Where</dt>
			<dd>
				{venue.name}
				<span class="details-sub">{venue.address}</span>
				<a class="link-row details-map" href={mapsUrlOf(venue)} target="_blank" rel="noopener noreferrer">
					<Icon name="map-pin" size={16} /> Open in Maps
				</a>
			</dd>
		</div>
		{#if dressCode}
			<div>
				<dt>Dress code</dt>
				<dd>{dressCode}</dd>
			</div>
		{/if}
		<div class="details-wide">
			<dt>What to bring</dt>
			<dd>
				<ul class="details-bring">
					{#each whatToBring(party) as item (item)}
						<li>{item}</li>
					{/each}
				</ul>
			</dd>
		</div>
	</dl>

	{#if !countdown.isFinished}
		<div class="details-clock">
			<p class="details-clock-label">{countdownLabel}</p>
			<NightCountdown value={countdown} />
		</div>
	{/if}
</section>

<style>
	.details-title {
		margin: 0;
		font-size: clamp(1.8rem, 5.6vw, 2.4rem);
		font-weight: 800;
		line-height: 1;
		letter-spacing: -0.025em;
	}

	.details-lede {
		margin: 12px 0 0;
		max-width: 40ch;
		font-size: clamp(1rem, 2.8vw, 1.1rem);
		line-height: 1.55;
		color: var(--tcz-text-soft);
		text-wrap: pretty;
	}

	.details-credits {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 22px 28px;
		margin: 24px 0 0;
		padding-top: 20px;
		border-top: 1px solid var(--tcz-edge);
	}

	.details-wide {
		grid-column: 1 / -1;
	}

	.details-credits dt {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.details-credits dd {
		display: grid;
		justify-items: start;
		gap: 3px;
		margin: 4px 0 0;
		font-size: clamp(1.1rem, 3.2vw, 1.3rem);
		font-weight: 700;
		line-height: 1.25;
	}

	.details-sub {
		font-size: 0.92rem;
		font-weight: 600;
		line-height: 1.4;
		color: var(--tcz-text-soft);
	}

	.details-map {
		margin-top: 6px;
		font-size: 0.92rem;
	}

	.details-bring {
		display: grid;
		gap: 6px;
		margin: 2px 0 0;
		padding: 0;
		list-style: none;
		font-size: 1rem;
		font-weight: 600;
		line-height: 1.4;
	}

	/* Each item is one small LED light, like a window on the hill. */
	.details-bring li {
		display: flex;
		align-items: baseline;
		gap: 10px;
	}

	.details-bring li::before {
		content: '';
		flex: none;
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: var(--tcz-led);
		transform: translateY(-2px);
	}

	.details-clock {
		margin-top: 28px;
		padding-top: 20px;
		border-top: 1px solid var(--tcz-edge);
	}

	.details-clock-label {
		margin: 0 0 10px;
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}
</style>
