<!--
	A score as a string of lights on a hairline wire: one light per point. Decoration for the eye only;
	the number next to it is what screen readers hear. Yours (or the leader on the TV) is in sodium.
-->
<script lang="ts">
	import { pointLightsFor } from './pointLights.ts';

	interface Props {
		points: number;
		isYours?: boolean;
		limit?: number;
	}

	let { points, isYours = false, limit }: Props = $props();

	const lights = $derived(pointLightsFor(points, limit));
</script>

<span class="point-lights" class:point-lights--yours={isYours} aria-hidden="true">
	{#each { length: lights.shown }, index (index)}
		<span class="point-light"></span>
	{/each}
	{#if lights.extra > 0}<span class="point-extra">+{lights.extra}</span>{/if}
</span>

<style>
	.point-lights {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--point-gap, 5px);
		min-height: var(--point-size, 6px);
	}

	.point-light {
		width: var(--point-size, 6px);
		height: var(--point-size, 6px);
		flex: none;
		border-radius: 50%;
		background: var(--tcz-led);
	}

	.point-lights--yours .point-light {
		background: var(--tcz-sodium);
	}

	.point-extra {
		margin-left: 2px;
		font-family: var(--tcz-font-data);
		font-size: 0.75em;
		color: var(--tcz-text-faint);
	}
</style>
