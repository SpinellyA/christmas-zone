<!-- Not found (and any other error): you've wandered off the road; the city is still down there. -->
<script lang="ts">
	import { page } from '$app/state';
	import Button from '#lib/components/Button.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import CityLights from '#lib/features/city-lights/CityLights.svelte';

	const isNotFound = $derived(page.status === 404);
	/** Error pages have no party data, so the city shows a fixed, mostly dark view. */
	const LOST_LIT = 0.3;
</script>

<svelte:head>
	<title>{isNotFound ? 'Not found' : 'Something broke'} · TheChristmasZone</title>
</svelte:head>

<main id="main-content" class="lost">
	<div class="lost-bar"><Wordmark monogram /></div>
	<div class="lost-inner">
		{#if isNotFound}
			<h1 class="lost-title" tabindex="-1">Wrong turn on the way up the hill.</h1>
			<p class="muted">There's nothing at this address. The party's back this way.</p>
		{:else}
			<h1 class="lost-title" tabindex="-1">The lights went out on our side.</h1>
			<p class="muted">This page failed to load. Try again, or head back to the party page.</p>
		{/if}
		<p class="lost-code data">{page.status}</p>
		<Button href="/" startIcon="house">Back to Home</Button>
	</div>
	<div class="lost-city">
		<CityLights seed="busay-lost" count={320} lit={LOST_LIT} />
	</div>
</main>

<style>
	.lost {
		display: flex;
		flex-direction: column;
		min-height: 100svh;
	}

	.lost-inner {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 16px;
		width: min(640px, calc(100% - 2 * var(--tcz-gutter)));
		margin: 0 auto;
		padding: clamp(56px, 14vh, 140px) 0 48px;
	}

	.lost-inner p {
		margin: 0;
	}

	.lost-title {
		margin: 0;
		font-size: clamp(2.4rem, 9vw, 4rem);
		font-weight: 800;
		line-height: 0.98;
		letter-spacing: -0.035em;
	}

	.lost-code {
		color: var(--tcz-text-faint);
		font-size: 0.85rem;
	}

	.lost-bar {
		display: flex;
		align-items: center;
		height: var(--tcz-top-bar);
		padding: 0 var(--tcz-gutter);
	}

	@media (min-width: 960px) {
		.lost-bar {
			padding: 0 var(--tcz-gutter-wide);
		}
	}

	.lost-city {
		position: relative;
		flex: none;
		height: 30svh;
		min-height: 160px;
		margin-top: auto;
	}

	.lost-city > :global(.city) {
		position: absolute;
		inset: 0;
	}
</style>
