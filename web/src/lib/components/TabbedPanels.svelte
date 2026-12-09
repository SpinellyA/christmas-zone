<!--
	Tabs with a city-white hairline under the chosen one (Schedule / Games).
	Built on bits-ui Tabs, so arrow keys, focus and screen readers work. Each tab's content comes from `panel`.
-->
<script lang="ts" generics="T extends string">
	import { Tabs } from 'bits-ui';
	import type { Snippet } from 'svelte';

	interface Props {
		label: string;
		tabs: readonly { value: T; label: string }[];
		value: T;
		panel: Snippet<[T]>;
	}

	let { label, tabs, value = $bindable(), panel }: Props = $props();
</script>

<Tabs.Root bind:value={() => value, (next) => (value = next as T)}>
	<Tabs.List class="tcz-tabs" aria-label={label}>
		{#each tabs as tab (tab.value)}
			<Tabs.Trigger class="tcz-tab" value={tab.value}>{tab.label}</Tabs.Trigger>
		{/each}
	</Tabs.List>
	{#each tabs as tab (tab.value)}
		<Tabs.Content class="tcz-tab-panel" value={tab.value}>
			{@render panel(tab.value)}
		</Tabs.Content>
	{/each}
</Tabs.Root>

<style>
	:global(.tcz-tabs) {
		display: flex;
		gap: 28px;
		border-bottom: 1px solid var(--tcz-edge);
	}

	:global(.tcz-tab) {
		position: relative;
		min-height: 48px;
		padding: 0 2px;
		border: 0;
		background: none;
		color: var(--tcz-text-faint);
		font-family: var(--tcz-font-display);
		font-size: 1.25rem;
		font-weight: 700;
		cursor: pointer;
		transition: color 0.2s var(--tcz-ease);
	}

	:global(.tcz-tab:hover) {
		color: var(--tcz-text-soft);
	}

	:global(.tcz-tab[data-state='active']) {
		color: var(--tcz-text);
	}

	:global(.tcz-tab::after) {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -1px;
		height: 1px;
		background: var(--tcz-city);
		transform: scaleX(0);
		transition: transform 0.3s var(--tcz-ease);
	}

	:global(.tcz-tab[data-state='active']::after) {
		transform: scaleX(1);
	}

	:global(.tcz-tab-panel) {
		padding-top: clamp(16px, 3vw, 28px);
	}

	:global(.tcz-tab-panel:focus-visible) {
		outline-offset: 6px;
	}
</style>
