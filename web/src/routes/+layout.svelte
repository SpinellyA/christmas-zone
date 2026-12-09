<!--
	The root of every page: fonts, the global styles and the toasts.
	In the browser it also restores who's signed in, starts the party clock ticking, connects to live updates
	(API mode) and turns new announcements into toasts.
-->
<script lang="ts">
	import '@fontsource-variable/overpass';
	import '@fontsource-variable/overpass/wght-italic.css';
	import '@fontsource-variable/overpass-mono';
	import '#lib/styles/global.css';
	import '#lib/styles/menu.css';
	import overpassUrl from '@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2?url';
	import overpassMonoUrl from '@fontsource-variable/overpass-mono/files/overpass-mono-latin-wght-normal.woff2?url';
	import { onMount, type Snippet } from 'svelte';
	import { page } from '$app/state';
	import { liveClock, liveParty, toasts, viewerSession } from '#lib/app/appState.svelte.ts';
	import { announcementService, isUsingApi, liveUpdates } from '#lib/app/services.ts';
	import ToastHost from '#lib/components/ToastHost.svelte';
	import { isPartyModeRoute } from '#lib/features/party-mode/partyModeRoute.ts';

	let { children }: { children: Snippet } = $props();

	/*
		Overpass draws its middle dot "·" with zero width, so the dot sits on the space after it and reads as
		"a ·b". This face borrows just that one character from Overpass Mono (the same file we already load), and
		--tcz-font-display/body list it first, so every "·" on the site keeps its spacing.
	*/
	const middleDotFace = `<style>@font-face{font-family:'TCZ Middle Dot';src:url(${overpassMonoUrl}) format('woff2');unicode-range:U+00B7;font-display:swap}</style>`;

	const isPartyMode = $derived(isPartyModeRoute(page.route.id));

	onMount(() => {
		viewerSession.load();
		liveClock.start();
		// The Host can move the party: every page's countdown, city and program follow the live details.
		liveParty.follow();
		// With the API, the prerendered public pages carry the dates from build time: read them again.
		if (isUsingApi) {
			void liveParty.refresh();
		}
		// With the API: connect to live updates if this device has a session (it then follows sign-in and sign-out).
		liveUpdates?.sync();
		// Every new announcement pops up wherever you are (with the API, live from the server), except on the TV,
		// which shows news its own way (a Breaking takeover or the announcement panel).
		return announcementService.onPosted((announcement) => {
			if (isPartyMode) {
				return;
			}
			toasts.show(
				`New announcement: ${announcement.title}`,
				announcement.tag === 'Breaking' ? 'warning' : 'info'
			);
		});
	});
</script>

<svelte:head>
	<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
	<link rel="preload" href={overpassUrl} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href={overpassMonoUrl} as="font" type="font/woff2" crossorigin="anonymous" />
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- a fixed string built from our own font URL -->
	{@html middleDotFace}
</svelte:head>

{@render children()}
{#if !isPartyMode}
	<ToastHost />
{/if}
