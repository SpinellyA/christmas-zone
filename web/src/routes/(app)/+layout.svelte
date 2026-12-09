<!--
	The frame for private pages. It waits for the saved sign-in to load (so nothing private flashes), then sends
	signed-out visitors to /join; signing out on a private page sends you there too.
	Every hub page ends on the overlook: a short, quiet band of the city along the bottom edge, lit as much as
	the countdown allows. Short pages push it down to the bottom of the screen; it always sits above the phone tab bar.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { liveClock, liveParty, viewerSession } from '#lib/app/appState.svelte.ts';
	import CityLights from '#lib/features/city-lights/CityLights.svelte';
	import { cityLitFraction } from '#lib/features/city-lights/cityLitFraction.ts';
	import AppShell from '#lib/features/navigation/AppShell.svelte';
	import { isPublicRoute } from '#lib/features/navigation/publicRoutes.ts';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	const canShow = $derived(
		viewerSession.isLoaded && (viewerSession.viewer !== null || isPublicRoute(page.url.pathname))
	);
	const lit = $derived(cityLitFraction(liveClock.now, liveParty.or(data.party)));

	$effect(() => {
		if (
			viewerSession.isLoaded &&
			viewerSession.viewer === null &&
			!isPublicRoute(page.url.pathname)
		) {
			goto('/join', { replace: true });
		}
	});
</script>

<AppShell>
	{#if canShow}
		<div class="hub">
			<div class="hub-page">{@render children()}</div>
			<div class="hub-city">
				<CityLights seed="busay-hub" count={130} {lit} withShore={false} />
			</div>
		</div>
	{/if}
</AppShell>

<style>
	/* At least a screen tall, so on a short page the city still sits on the bottom edge. */
	.hub {
		display: flex;
		flex-direction: column;
		min-height: calc(100svh - var(--tcz-top-bar));
	}

	.hub-page {
		flex: 1 0 auto;
	}

	/* Signed-in phones: the main area already leaves room for the tab bar, so the city stops above it. */
	@media (max-width: 959px) {
		.hub {
			min-height: calc(100svh - var(--tcz-top-bar) - var(--tcz-bottom-bar));
		}

		/* The page's own bottom space was sized for the tab bar; the band takes over that job here. */
		.hub-page > :global(.tcz-page) {
			padding-bottom: 40px;
		}
	}

	/* Short and quiet: a thin strip of the city under one slate hairline, clear of the content above. */
	.hub-city {
		position: relative;
		flex: none;
		height: clamp(56px, 9vw, 96px);
		margin-top: 24px;
		border-top: 1px solid var(--tcz-edge);
		pointer-events: none;
	}

	.hub-city > :global(.city) {
		position: absolute;
		inset: 8px 0 0;
	}
</style>
