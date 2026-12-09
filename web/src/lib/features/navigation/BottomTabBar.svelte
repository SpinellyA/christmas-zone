<!--
	Phone navigation: a thin 60px bar with the four main tabs plus "More". Faint labels; the active tab is
	city-white with a lit dot above it, so the page stays the main thing on screen. Hidden from 960px.
-->
<script lang="ts">
	import { page } from '$app/state';
	import Icon from '#lib/components/icons/Icon.svelte';
	import { isActiveNavItem, navItems } from './navItems.ts';

	interface Props {
		isMoreOpen: boolean;
		onMoreClick: () => void;
	}

	let { isMoreOpen, onMoreClick }: Props = $props();

	const tabItems = navItems.filter((item) => item.inTabBar);
</script>

<nav class="tab-bar" aria-label="Main">
	{#each tabItems as item (item.href)}
		{@const isActive = !isMoreOpen && isActiveNavItem(item, page.url.pathname)}
		<a
			class="tab"
			class:tab--active={isActive}
			href={item.href}
			aria-current={isActive ? 'page' : undefined}
		>
			<Icon name={item.icon} size={20} />
			<span>{item.shortTitle}</span>
		</a>
	{/each}
	<button
		type="button"
		class="tab"
		class:tab--active={isMoreOpen}
		aria-haspopup="dialog"
		aria-expanded={isMoreOpen}
		onclick={onMoreClick}
	>
		<Icon name="more" size={20} />
		<span>More</span>
	</button>
</nav>

<style>
	.tab-bar {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 1200;
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		height: calc(var(--tcz-bottom-bar) + env(safe-area-inset-bottom));
		padding-bottom: env(safe-area-inset-bottom);
		border-top: 1px solid var(--tcz-edge);
		background: var(--tcz-sky);
	}

	@media (min-width: 960px) {
		.tab-bar {
			display: none;
		}
	}

	.tab {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 3px;
		border: 0;
		background: none;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
		text-decoration: none;
		cursor: pointer;
		transition: color 0.2s;
	}

	.tab--active {
		color: var(--tcz-text);
	}

	/* A lit dot above the active tab, sitting on the bar's hairline. */
	.tab--active::before {
		content: '';
		position: absolute;
		top: -3px;
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: var(--tcz-city);
	}
</style>
