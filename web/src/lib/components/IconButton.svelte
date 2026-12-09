<!-- A quiet square button that's just an icon (edit, remove, fullscreen). The label is what screen readers say. -->
<script lang="ts">
	import Icon from './icons/Icon.svelte';
	import type { IconName } from './icons/iconRegistry.ts';

	interface Props {
		icon: IconName;
		label: string;
		href?: string;
		onclick?: (event: MouseEvent) => void;
	}

	let { icon, label, href, onclick }: Props = $props();
</script>

{#if href}
	<a {href} class="icon-button" aria-label={label} title={label}>
		<Icon name={icon} size={20} />
	</a>
{:else}
	<button type="button" class="icon-button" aria-label={label} title={label} {onclick}>
		<Icon name={icon} size={20} />
	</button>
{/if}

<style>
	.icon-button {
		display: inline-grid;
		place-items: center;
		width: 44px;
		height: 44px;
		flex: none;
		padding: 0;
		border: 1px solid transparent;
		border-radius: var(--tcz-radius-control);
		background: transparent;
		color: var(--tcz-text-soft);
		cursor: pointer;
		transition:
			border-color 0.2s var(--tcz-ease),
			color 0.2s var(--tcz-ease);
	}

	.icon-button:hover {
		border-color: var(--tcz-slate-bright);
		color: var(--tcz-text);
	}
</style>
