<!-- Shows its contents to the Host only; everyone else gets a plain line (and, on the mock data, how to try it). -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { viewerSession } from '#lib/app/appState.svelte.ts';
	import { isUsingApi } from '#lib/app/services.ts';

	let { children }: { children: Snippet } = $props();

	const isHost = $derived(viewerSession.viewer !== null && viewerSession.isHost);
</script>

{#if isHost}
	{@render children()}
{:else}
	<p class="empty-line">
		Only the Host can use this page.{#if !isUsingApi}
			Switch to AndiNorth, the demo Host, from the Demo menu to try it.{/if}
	</p>
{/if}
