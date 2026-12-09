<!-- One way of getting there (or home): a small drawn icon, a bold label, and the details. -->
<script lang="ts">
	import Icon from '#lib/components/icons/Icon.svelte';
	import type { IconName } from '#lib/components/icons/iconRegistry.ts';

	interface Props {
		icon: IconName;
		title: string;
		text: string;
	}

	let { icon, title, text }: Props = $props();
</script>

<li class="direction">
	<span class="direction-icon"><Icon name={icon} size={22} /></span>
	<div>
		<h3 class="row-title direction-title">{title}</h3>
		<p class="row-meta direction-text">{text}</p>
	</div>
</li>

<style>
	.direction {
		display: grid;
		grid-template-columns: 24px minmax(0, 1fr);
		gap: 16px;
		padding: 18px 0;
	}

	.direction:first-child {
		padding-top: 0;
	}

	.direction-icon {
		margin-top: 3px;
		color: var(--tcz-text-soft);
	}

	.direction-title {
		margin: 0;
	}

	.direction-text {
		margin: 6px 0 0;
		max-width: 52ch;
		font-size: 1rem;
	}
</style>
