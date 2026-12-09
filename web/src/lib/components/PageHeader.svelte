<!--
	Every inner page opens with a big title and a short lede. `signpost` is an optional supporting line;
	it sits under the title on a short hairline leader (never above it as an eyebrow), so the title always leads.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		signpost?: string;
		/** The short intro under the title. */
		children?: Snippet;
	}

	let { title, signpost, children }: Props = $props();
</script>

<header class="page-header">
	<h1 class="page-title" tabindex="-1">{title}</h1>
	{#if signpost}
		<p class="page-signpost">{signpost}</p>
	{/if}
	{#if children}
		<div class="page-lede">{@render children()}</div>
	{/if}
</header>

<style>
	.page-header {
		margin-bottom: clamp(40px, 8vw, 72px);
	}

	.page-title {
		margin: 0;
		font-size: clamp(2.6rem, 9vw, 4.8rem);
		font-weight: 800;
		line-height: 0.95;
		letter-spacing: -0.03em;
	}

	/* The supporting line: a short hairline leader, like a label pointing at a light. */
	.page-signpost {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 16px 0 0;
		font-size: 0.85rem;
		color: var(--tcz-text-soft);
	}

	.page-signpost::before {
		content: '';
		width: 24px;
		height: 1px;
		flex: none;
		background: var(--tcz-slate-bright);
	}

	.page-lede {
		margin: 18px 0 0;
		max-width: 46ch;
		font-size: clamp(1.05rem, 3vw, 1.25rem);
		line-height: 1.55;
		color: var(--tcz-text-soft);
	}
</style>
