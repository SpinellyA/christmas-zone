<!-- The one way in for visitors. Same label everywhere (top bar, hero, closing) so it reads as one action. -->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';

	interface Props {
		/** Small outlined version for the top bar. */
		compact?: boolean;
	}

	let { compact = false }: Props = $props();
</script>

{#if compact}
	<Button href="/join" variant="outlined" size="small">I'm on the guest list</Button>
{:else}
	<Button href="/join" size="large" endIcon="arrow-right">I'm on the guest list</Button>
{/if}
