<!--
	The credit line under the city: the photo's author and licence while the photo shows, the map data, tiles and
	terrain once the map is up. Small and faint, but always there (both licences ask for it).
-->
<script lang="ts">
	import { MAP_CREDITS, PHOTO_CREDIT, type Credit } from './cityAttribution.ts';
	import type { CityMode } from './cityMode.ts';

	interface Props {
		mode: CityMode;
	}

	let { mode }: Props = $props();

	const credits: readonly Credit[] = $derived(mode === 'map' ? MAP_CREDITS : [PHOTO_CREDIT]);
</script>

<p class="credit">
	{#each credits as credit, index (index)}
		<span class="credit-part">
			{#each credit as link, linkIndex (linkIndex)}
				{#if link.href}<a href={link.href} target="_blank" rel="noopener">{link.text}</a>{:else}{link.text}{/if}{' '}
			{/each}
		</span>
	{/each}
</p>

<style>
	/* On a patch of black at the city's bottom-right, so it never sits on lights. */
	.credit {
		position: absolute;
		right: 0;
		bottom: 0;
		z-index: 3;
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0 10px;
		max-width: min(100%, 720px);
		margin: 0;
		padding: 3px 10px 3px 12px;
		background: var(--tcz-sky);
		font-size: 0.68rem;
		font-weight: 600;
		line-height: 1.5;
		color: var(--tcz-text-faint);
	}

	.credit a {
		color: inherit;
		text-decoration: underline;
		text-decoration-color: var(--tcz-slate);
		text-underline-offset: 2px;
	}

	.credit a:hover {
		color: var(--tcz-text-soft);
		text-decoration-color: currentColor;
	}

	.credit a:focus-visible {
		outline: 2px solid var(--tcz-city);
		outline-offset: 2px;
	}

	@media (max-width: 759px) {
		/* Phones: along the top, over the far shore, so the House on the ridge below stays clear. */
		.credit {
			top: 0;
			bottom: auto;
			font-size: 0.62rem;
			padding: 2px 8px;
		}
	}
</style>
