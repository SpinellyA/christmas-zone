<!--
	The shared frame of /join and /invite/{token}: the wordmark, one column on the black sky,
	and the city lights along the bottom of the screen. `wide` gives the invite page room for the party details
	beside the code on big screens. `cityMarkers` go into the city (e.g. your own light, once you've joined).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import CityLights from '#lib/features/city-lights/CityLights.svelte';

	interface Props {
		/** How much of the city is lit (follows the countdown). */
		lit: number;
		wide?: boolean;
		cityMarkers?: Snippet;
		children: Snippet;
	}

	let { lit, wide = false, cityMarkers, children }: Props = $props();
</script>

<div class="join">
	<div class="join-column" class:join-column--wide={wide}>
		<Wordmark large />
		{@render children()}
	</div>
	<div class="join-city">
		<CityLights seed="busay-join" count={320} {lit} switchSpread={wide ? 2 : 5}>
			{@render cityMarkers?.()}
		</CityLights>
	</div>
</div>

<style>
	.join {
		display: flex;
		flex-direction: column;
		min-height: 100svh;
	}

	.join-column {
		display: flex;
		flex-direction: column;
		gap: 28px;
		width: min(480px, calc(100% - 2 * var(--tcz-gutter)));
		margin: 0 auto;
		padding: 56px 0 48px;
	}

	.join-column--wide {
		width: min(1040px, calc(100% - 2 * var(--tcz-gutter)));
	}

	@media (min-width: 960px) {
		.join-column--wide {
			width: min(1040px, calc(100% - 2 * var(--tcz-gutter-wide)));
		}
	}

	.join-city {
		position: relative;
		flex: 1 0 auto;
		height: 24svh;
		min-height: 150px;
		margin-top: auto;
	}

	.join-city > :global(.city) {
		position: absolute;
		inset: 0;
	}

	/* The sign-in sits straight on the night sky: no box around it. */
	.join-column :global(.join-card) {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 16px;
		margin: 0;
		padding-top: clamp(24px, 6vw, 48px);
	}

	.join-column :global(.join-card p) {
		margin: 0;
	}

	.join-column :global(.join-title) {
		margin: 0;
		font-size: clamp(2.3rem, 9vw, 3.3rem);
		font-weight: 800;
		line-height: 0.98;
		letter-spacing: -0.035em;
		text-wrap: balance;
	}

	.join-column :global(.join-small) {
		margin: 0;
		font-size: 0.9rem;
	}
</style>
