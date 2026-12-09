<!--
	Before the draw: the same plate as the reveal, but the city is dark and nobody's light is picked out yet.
	The draw date sits where your match's name will go.
-->
<script lang="ts">
	import CityLights from '#lib/features/city-lights/CityLights.svelte';
	import { shortDate, type Instant } from '#lib/shared/time/partyTime.ts';
	import { DARK_CITY } from './matchLightHold.ts';

	interface Props {
		drawOn: Instant;
	}

	let { drawOn }: Props = $props();
</script>

<div class="sealed-stage">
	<div class="sealed" role="img" aria-label="Names are drawn on {shortDate(drawOn)}">
		<span class="sealed-top" aria-hidden="true">
			<span>Secret Santa</span>
			<span>Not drawn yet</span>
		</span>
		<span class="sealed-view" aria-hidden="true">
			<CityLights seed="santa-reveal" count={170} lit={DARK_CITY} withShore={false} />
		</span>
		<span class="sealed-words" aria-hidden="true">
			<span class="sealed-text">Every light is still off.</span>
			<span class="sealed-date">
				Names are drawn on <span class="data">{shortDate(drawOn)}</span>
			</span>
		</span>
	</div>
	<p class="sealed-caption">
		Until then, fill in your wishlist so whoever draws you has a head start.
	</p>
</div>

<style>
	.sealed-stage {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.sealed {
		display: flex;
		flex-direction: column;
		width: min(100%, 360px);
		aspect-ratio: 5 / 7;
		padding: 16px 20px 22px;
		overflow: clip;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: var(--tcz-radius);
		background: var(--tcz-sky);
	}

	.sealed-top {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		font-size: 0.72rem;
		color: var(--tcz-text-faint);
	}

	.sealed-view {
		position: relative;
		flex: 1;
		margin: 14px -20px 0;
		border-block: 1px solid var(--tcz-edge);
	}

	.sealed-view > :global(.city) {
		position: absolute;
		inset: 0;
	}

	.sealed-words {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-height: 7.4rem;
		padding-top: 18px;
	}

	.sealed-text {
		max-width: 14ch;
		font-size: 1.55rem;
		font-weight: 800;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	.sealed-date {
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--tcz-text-soft);
	}

	.sealed-caption {
		max-width: 340px;
		margin: 20px 0 0;
		text-align: center;
		color: var(--tcz-text-soft);
	}
</style>
