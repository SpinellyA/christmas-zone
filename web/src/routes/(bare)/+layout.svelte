<!-- Pages without navigation: the join screens and Party Mode on the TV. No sign-in required. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<main id="main-content" class="bare-page">
	{@render children()}
</main>

<style>
	.bare-page {
		position: relative;
		z-index: 1;
		min-height: 100svh;
	}
</style>
