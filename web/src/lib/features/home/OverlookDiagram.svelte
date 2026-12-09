<!--
	Where the house is, drawn as a cross-section of the view: the Busay ridge as one hairline, the TCZ House light
	on it, and the lights of Cebu City spread out below. Labels are HTML so they stay readable on phones.
-->
<script lang="ts">
	import { layoutCityLights } from '#lib/features/city-lights/cityLightLayout.ts';

	interface Props {
		/** "Busay" */
		area: string;
		lit: number;
	}

	let { area, lit }: Props = $props();

	const WIDTH = 600;
	const HEIGHT = 260;
	const HOUSE = { x: 196, y: 62 };
	/** The city's patch of the drawing, below and right of the ridge. */
	const CITY = { left: 250, top: 170, width: 345, height: 74 };

	const cityLights = $derived(
		layoutCityLights({ seed: 'overlook-diagram', count: 150, withShore: false }).map((light) => ({
			x: CITY.left + light.x * CITY.width,
			y: CITY.top + ((light.y - 0.2) / 0.8) * CITY.height,
			r: Math.min(light.radius, 1.4),
			on: light.rank < lit,
			tone: light.tone
		}))
	);
</script>

<figure class="overlook">
	<div class="overlook-drawing">
		<svg viewBox="0 0 {WIDTH} {HEIGHT}" aria-hidden="true" focusable="false">
			<!-- The ridge: up from the left, the house near the top, then down to the city's edge. -->
			<path
				class="overlook-ridge"
				d="M0 128 C 60 118, 120 70, {HOUSE.x} {HOUSE.y + 4} S 250 92, 290 132 S 360 186, 420 200 S 540 214, 600 216"
			/>
			<line class="overlook-ground" x1="0" y1="252" x2={WIDTH} y2="252" />
			{#each cityLights as light, index (index)}
				<circle
					cx={light.x}
					cy={light.y}
					r={light.r}
					class="overlook-light overlook-light--{light.tone}"
					class:overlook-light--on={light.on}
				/>
			{/each}
			<circle class="overlook-house-ring" cx={HOUSE.x} cy={HOUSE.y} r="10" />
			<circle class="overlook-house" cx={HOUSE.x} cy={HOUSE.y} r="4.5" />
			<line class="overlook-leader" x1={HOUSE.x} y1={HOUSE.y - 14} x2={HOUSE.x} y2="8" />
		</svg>
		<span class="overlook-label overlook-label--house" style:left="{(HOUSE.x / WIDTH) * 100}%">
			<strong>The TCZ House</strong>
			<span>{area}, up in the hills</span>
		</span>
		<span class="overlook-label overlook-label--city">
			<strong>Cebu City</strong>
			<span>below</span>
		</span>
	</div>
	<figcaption class="visually-hidden">
		The TCZ House sits up on the ridge in {area}, with the lights of Cebu City spread out below it.
	</figcaption>
</figure>

<style>
	.overlook {
		margin: 0;
	}

	.overlook-drawing {
		position: relative;
		aspect-ratio: 600 / 260;
	}

	.overlook-drawing svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.overlook-ridge {
		fill: none;
		stroke: var(--tcz-slate-bright);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}

	.overlook-ground,
	.overlook-leader {
		stroke: var(--tcz-slate);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}

	.overlook-light {
		fill: var(--tcz-light-off);
	}

	.overlook-light--on.overlook-light--sodium {
		fill: var(--tcz-sodium);
	}

	.overlook-light--on.overlook-light--led {
		fill: var(--tcz-led);
	}

	.overlook-light--on.overlook-light--blue {
		fill: var(--tcz-dim-blue);
	}

	.overlook-house {
		fill: var(--tcz-sodium);
	}

	.overlook-house-ring {
		fill: none;
		stroke: var(--tcz-sodium);
		stroke-width: 1;
		opacity: 0.5;
		vector-effect: non-scaling-stroke;
	}

	.overlook-label {
		position: absolute;
		display: grid;
		gap: 2px;
		font-size: 0.9rem;
		line-height: 1.2;
		white-space: nowrap;
	}

	.overlook-label strong {
		font-weight: 700;
		color: var(--tcz-text);
	}

	.overlook-label span {
		font-size: 0.78rem;
		color: var(--tcz-text-soft);
	}

	.overlook-label--house {
		top: 0;
		padding-left: 10px;
	}

	.overlook-label--house span {
		color: var(--tcz-sodium);
	}

	.overlook-label--city {
		right: 0;
		top: 48%;
		text-align: right;
	}
</style>
