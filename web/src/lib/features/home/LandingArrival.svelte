<!--
	The landing page's arrival, once per page load: the title strikes on letter by letter, the facts settle, the 3D
	city starts building, the TCZ House's leader draws up, and the crew rows strike on as they scroll in.
	Wrap the hero and the city in it; its snippet hands the city gate to the city. The sequence itself lives in
	landingArrival.ts (the action), arrivalPlan.ts (the timings) and arrivalTimeline.ts (GSAP).
	- The prerendered HTML is the final state. With scripts on, the CSS below holds the title unlit (and the facts and
	  the House's label hidden) from the first paint until GSAP takes over, so nothing flashes. If GSAP never takes
	  over, the hold lets go by itself after 3s.
	- Reduced motion, or a second visit in the same page load: no sequence, everything as it ends up.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { browser } from '$app/env';
	import { CityArrivalGate } from '#lib/features/city-3d/cityArrivalGate.ts';
	import { arrivalMemory } from './arrivalMemory.ts';
	import { arrivalModeFor } from './arrivalPlan.ts';
	import { landingArrival } from './landingArrival.ts';

	interface Props {
		children: Snippet<[CityArrivalGate]>;
	}

	let { children }: Props = $props();

	const mode = arrivalModeFor({
		isBrowser: browser,
		prefersReducedMotion: browser && matchMedia('(prefers-reduced-motion: reduce)').matches,
		hasPlayed: arrivalMemory.hasPlayed
	});
	const cityGate = new CityArrivalGate(mode === 'play');
</script>

<div class="arrival" use:landingArrival={{ mode, cityGate }}>
	{@render children(cityGate)}
</div>

<style>
	.arrival {
		display: contents;
	}

	/* Before the arrival takes over (no data-arrival-state yet): the title is an unlit sign, the facts and the
	   House's label wait. Each hold lets go on its own after 3s (CSS_HOLD_MS), so no script can strand them. */
	@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
		.arrival:not([data-arrival-state]) :global([data-arrival-part='title']) {
			animation: arrival-hold 3s steps(1, end) both;
		}

		.arrival:not([data-arrival-state]) :global([data-arrival-part='fact']),
		.arrival:not([data-arrival-state]) :global([data-arrival-part^='house-']) {
			animation: arrival-hold-hidden 3s steps(1, end) both;
		}

		/* While it plays, the House's leader and label (flat, or the 3D city's once it's up) wait for their beat. */
		/* The state attributes are set by the action, so the compiler can't see them: hence :global. */
		.arrival:global([data-arrival-state='playing']:not([data-arrival-house]))
			:global([data-arrival-part^='house-']) {
			opacity: 0;
		}
	}

	/* The unlit title: faintly there, like a switched-off sign (UNLIT_OPACITY). */
	@keyframes -global-arrival-hold {
		from {
			opacity: 0.1;
		}
	}

	@keyframes -global-arrival-hold-hidden {
		from {
			opacity: 0;
		}
	}
</style>
