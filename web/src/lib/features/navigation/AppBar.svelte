<!--
	One slim bar on every screen size. Signed-in friends get the desktop links and their light; visitors get
	the TCZ wordmark and "I'm on the guest list". On Home the bar is just more sky: no line, no fill.
-->
<script lang="ts">
	import { viewerSession } from '#lib/app/appState.svelte.ts';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import GuestListButton from '#lib/features/join/GuestListButton.svelte';
	import AppTopNav from './AppTopNav.svelte';
	import DemoMenu from './DemoMenu.svelte';

	interface Props {
		isOnHome: boolean;
	}

	let { isOnHome }: Props = $props();

	const viewer = $derived(viewerSession.viewer);
</script>

<header class="app-bar" class:app-bar--over-hero={isOnHome}>
	<div class="app-bar-inner">
		<!-- On Home the hero already spells out the full name; visitors get the monogram so the button fits on a phone. -->
		<Wordmark monogram={isOnHome || viewer === null} />
		<div class="app-bar-actions">
			<!-- Visitors' way in is in the built HTML too, so the first view always has it, on every screen size. -->
			{#if viewer}
				<AppTopNav {viewer} />
			{:else}
				<GuestListButton compact />
			{/if}
			<!-- The TV (a Party Mode display session) gets no demo controls. -->
			{#if !viewerSession.isPartyScreen}
				<DemoMenu />
			{/if}
		</div>
	</div>
</header>

<style>
	.app-bar {
		position: sticky;
		top: 0;
		z-index: 1100;
		height: var(--tcz-top-bar);
		border-bottom: 1px solid var(--tcz-edge);
		background: var(--tcz-sky);
	}

	/* On Home the bar is part of the sky: no hairline under it. */
	.app-bar--over-hero {
		border-bottom-color: transparent;
	}

	/* Lines the bar's content up with the page column below it. */
	.app-bar-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		height: 100%;
		max-width: 1040px;
		margin: 0 auto;
		padding: 0 var(--tcz-gutter);
	}

	.app-bar--over-hero .app-bar-inner {
		max-width: 1280px;
	}

	@media (min-width: 960px) {
		.app-bar-inner {
			padding: 0 var(--tcz-gutter-wide);
		}
	}

	.app-bar-actions {
		display: flex;
		align-items: center;
		gap: 4px;
	}
</style>
