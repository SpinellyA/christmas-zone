<!-- Public pages (landing, guest list, player cards): anyone can open them, signed in or not. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import AppShell from '#lib/features/navigation/AppShell.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<AppShell>{@render children()}</AppShell>
