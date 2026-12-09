<!--
	The frame around every page with navigation: the slim top bar, the page, and (for signed-in friends on phones)
	the bottom tab bar with its "More" sheet. Both the public and the private route groups use it.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { viewerSession } from '#lib/app/appState.svelte.ts';
	import AppBar from './AppBar.svelte';
	import BottomTabBar from './BottomTabBar.svelte';
	import MoreSheet from './MoreSheet.svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	let isMoreOpen = $state(false);
	const viewer = $derived(viewerSession.viewer);
	const isOnHome = $derived(page.url.pathname === '/');

	// Close the sheet whenever the page changes.
	$effect(() => {
		void page.url.pathname;
		isMoreOpen = false;
	});
</script>

<a class="skip-link" href="#main-content">Skip to content</a>
<AppBar {isOnHome} />

<main id="main-content" class="app-main" class:app-main--signed-in={viewer !== null}>
	{@render children()}
</main>

{#if viewer}
	<MoreSheet bind:open={isMoreOpen} />
	<BottomTabBar {isMoreOpen} onMoreClick={() => (isMoreOpen = !isMoreOpen)} />
{/if}

<style>
	.app-main {
		position: relative;
		z-index: 1;
	}

	/* Leave room for the phone tab bar under the last line of the page. */
	.app-main--signed-in {
		padding-bottom: calc(var(--tcz-bottom-bar) + env(safe-area-inset-bottom));
	}

	@media (min-width: 960px) {
		.app-main--signed-in {
			padding-bottom: 0;
		}
	}
</style>
