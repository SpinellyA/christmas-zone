<!--
	The city at night, seen from Busay: a field of tiny round lights (sodium, LED white, the odd dim blue).
	- `view="overlook"` is the full view from the hill: Mactan's shore under the horizon hairline, the dark channel,
	  then the city in perspective with sodium streets converging on the waterfront, and the Busay hill's edge as a
	  black silhouette in the near-left corner. `view="patch"` (the default) is a small slice of the city.
	- `lit` (0 to 1) is how much of the city is switched on. Lights with a lower rank switch on first, and a light
	  that's off is almost invisible, so a month out the view is sparse and on the night it's dense.
	- On arrival, the lit lights switch on one by one in rank order; later, any light that turns on does the same.
	- A few lights flicker slowly. With reduced motion the field is still.
	The layout is seeded, so the prerendered HTML is identical on every build. Markers (the TCZ House, friends)
	go in `children`: they're positioned in the same 0-to-1 space with `--x` and `--y`.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { ridgeLinePath, ridgeShapePath } from './busayRidge.ts';
	import { layoutCityLights } from './cityLightLayout.ts';
	import { layoutOverlook, type FieldClearing } from './overlookLayout.ts';

	interface Props {
		/** Same seed, same city. */
		seed: string;
		/** Roughly how many lights to draw. ~340 for the overlook's city body, ~150 for a small patch. */
		count: number;
		/** How much of the city is switched on, 0 to 1. */
		lit: number;
		/** The full view from the hill, or a small patch of the city. */
		view?: 'overlook' | 'patch';
		/** Patch view only: the far shore, the water and the bridge along the top edge. */
		withShore?: boolean;
		/** Overlook only: patches kept dark behind labels. */
		clearings?: readonly FieldClearing[];
		/** What a screen reader hears. Without it, the field is decoration and hidden from assistive tech. */
		label?: string;
		/**
		 * How long the switch-on sweep takes, in seconds: a light waits for its share of the sweep before it strikes.
		 * 5 on arrival (the city fills in slowly); 0 when the field follows a gesture and must answer at once.
		 */
		switchSpread?: number;
		children?: Snippet;
		class?: string;
	}

	let {
		seed,
		count,
		lit,
		view = 'patch',
		withShore = true,
		clearings = [],
		label,
		switchSpread = 5,
		children,
		class: className = ''
	}: Props = $props();

	const isOverlook = $derived(view === 'overlook');

	const lights = $derived(
		(isOverlook
			? layoutOverlook({ seed, count, clearings })
			: layoutCityLights({ seed, count, withShore })
		).map((light) => ({
			cx: `${(light.x * 100).toFixed(2)}%`,
			cy: `${(light.y * 100).toFixed(2)}%`,
			r: light.radius,
			rank: light.rank,
			className: `l ${light.tone}${light.distance === 'near' ? '' : light.distance === 'far' ? ' z0' : ' z1'}${light.isDetail ? ' d' : ''}${light.flicker ? ' f' : ''}`,
			style: light.flicker
				? `--r:${light.rank};--fd:${light.flicker.duration}s;--fo:${light.flicker.delay}s`
				: `--r:${light.rank}`
		}))
	);
</script>

<div
	class="city {className}"
	style:--switch-spread="{switchSpread}s"
	style:--lit={Math.max(lit, 0.05)}
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
>
	<svg class="city-sky" width="100%" height="100%" aria-hidden="true" focusable="false">
		{#if withShore || isOverlook}
			<line class="city-horizon" x1="0" x2="100%" y1="0.5" y2="0.5" />
		{/if}
		{#each lights as light, index (index)}
			<circle
				cx={light.cx}
				cy={light.cy}
				r={light.r}
				class={light.rank < lit ? `${light.className} on` : light.className}
				style={light.style}
			/>
		{/each}
	</svg>
	{#if isOverlook}
		<!-- The Busay hill in the foreground: black ground under one hairline, in front of the city. -->
		<svg
			class="city-hill"
			viewBox="0 0 100 100"
			preserveAspectRatio="none"
			aria-hidden="true"
			focusable="false"
		>
			<path class="city-hill-ground" d={ridgeShapePath()} />
			<path class="city-hill-edge" d={ridgeLinePath()} />
		</svg>
	{/if}
	{@render children?.()}
</div>

<style>
	.city {
		position: relative;
		width: 100%;
		height: 100%;
	}

	.city-sky,
	.city-hill {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}

	/* The horizon: one faint slate hairline where the sky meets the far shore. */
	.city-horizon {
		stroke: var(--tcz-slate);
		stroke-width: 1;
	}

	.city-hill-ground {
		fill: var(--tcz-sky);
	}

	.city-hill-edge {
		fill: none;
		stroke: var(--tcz-slate-bright);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}

	/* A light that's off is barely there: enough to keep the city's shape, never enough to look lit. */
	.l {
		fill: var(--tcz-light-dark);
	}

	.l.on.sodium {
		--lamp: var(--tcz-sodium);
	}

	.l.on.led {
		--lamp: var(--tcz-led);
	}

	.l.on.blue {
		--lamp: var(--tcz-dim-blue);
	}

	.l.on {
		fill: var(--lamp);
	}

	/* Far lights are smaller and dimmer: the city fades toward the horizon by distance, not by haze. */
	.l.z0 {
		fill-opacity: 0.5;
	}

	.l.z1 {
		fill-opacity: 0.75;
	}

	/* Phones show a narrower slice of the same city: the far-away detail is skipped so it stays crisp. */
	@media (max-width: 640px) {
		.l.d {
			display: none;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		/* Switching on, in rank order across the sweep, whatever share of the city is lit: a strike, a stutter, steady. */
		.l.on {
			animation: switch-on 0.7s steps(1, end) calc(var(--r) / var(--lit) * var(--switch-spread)) both;
		}

		/* Sodium lamps take a moment longer to warm up than LEDs. */
		.l.on.sodium {
			animation-duration: 1.1s;
		}

		/* A few lights twinkle: a slow, irregular dip every 2 to 6 seconds. */
		.l.on.f {
			animation:
				switch-on 0.7s steps(1, end) calc(var(--r) / var(--lit) * var(--switch-spread)) both,
				flicker var(--fd) linear calc(var(--r) / var(--lit) * var(--switch-spread) + 1s + var(--fo))
					infinite;
		}
	}

	@keyframes switch-on {
		0% {
			fill: var(--tcz-light-dark);
		}
		20% {
			fill: var(--lamp);
		}
		34% {
			fill: var(--tcz-light-dark);
		}
		48% {
			fill: var(--lamp);
		}
		100% {
			fill: var(--lamp);
		}
	}

	@keyframes flicker {
		0%,
		100% {
			opacity: 1;
		}
		6% {
			opacity: 0.4;
		}
		9% {
			opacity: 0.95;
		}
		13% {
			opacity: 0.55;
		}
		19% {
			opacity: 1;
		}
		58% {
			opacity: 1;
		}
		62% {
			opacity: 0.7;
		}
		67% {
			opacity: 1;
		}
	}
</style>
