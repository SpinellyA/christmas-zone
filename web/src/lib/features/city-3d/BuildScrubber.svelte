<!--
	The build-time scrubber under the landing page's city: drag from a month out to the night (and the morning after)
	and the city builds itself, or unbuilds, to match. Let go and it springs back to now. It's a real range input,
	so keys work (arrows a day at a time, Home and End), and a screen reader hears where it is in words.
	It only changes what the city shows, never any real data.
-->
<script lang="ts">
	import { liveClock } from '#lib/app/appState.svelte.ts';
	import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
	import type { Instant } from '#lib/shared/time/partyTime.ts';
	import {
		instantAtScrub,
		readScrub,
		scrubAtInstant,
		SCRUB_AFTER,
		SCRUB_MAX,
		SCRUB_MIN,
		SCRUB_NIGHT
	} from './buildScrub.ts';
	import { BuildScrubber } from './buildScrubber.svelte.ts';

	interface Props {
		party: PartyDetails;
		/** The moment picked, for the city to show; null while the scrubber follows now. */
		scrubbedAt?: Instant | null;
	}

	let { party, scrubbedAt = $bindable(null) }: Props = $props();

	const nowValue = $derived(scrubAtInstant(liveClock.now, party));
	const scrubber = new BuildScrubber(() => nowValue);
	const shown = $derived(scrubber.value ?? nowValue);
	const step = $derived(Math.round(shown));
	const reading = $derived(readScrub(shown, party));
	const steps = Array.from({ length: SCRUB_MAX - SCRUB_MIN + 1 }, (_, index) => SCRUB_MIN + index);

	/** Where a value sits along the track, as a share of its width. */
	function along(value: number): number {
		return (value - SCRUB_MIN) / (SCRUB_MAX - SCRUB_MIN);
	}

	function stepKind(value: number): 'month' | 'night' | 'after' {
		if (value < SCRUB_NIGHT) {
			return 'month';
		}
		return value < SCRUB_AFTER ? 'night' : 'after';
	}

	$effect(() => {
		// The city changes a step at a time, so the spring back only redraws it once per step it passes.
		scrubbedAt = scrubber.value === null ? null : instantAtScrub(Math.round(scrubber.value), party);
	});

	$effect(() => () => scrubber.dispose());
</script>

<div class="scrub" class:scrub--held={scrubber.value !== null}>
	<div class="scrub-reading">
		<label class="scrub-label" for="build-scrubber">Watch it build</label>
		<p class="scrub-now" aria-hidden="true">
			<span class="scrub-stamp">{reading.stamp}</span>
			<span class="scrub-words">
				{#if reading.count !== null}<span class="scrub-count">{reading.count}</span>{/if}
				{reading.words}
			</span>
		</p>
	</div>
	<div class="scrub-track">
		<svg class="scrub-lights" aria-hidden="true" focusable="false">
			{#each steps as value (value)}
				<circle
					class="scrub-light scrub-light--{stepKind(value)}"
					class:scrub-light--on={value <= step}
					cx="{along(value) * 100}%"
					cy="50%"
					r={value === SCRUB_NIGHT ? 2.5 : 1.5}
				/>
			{/each}
		</svg>
		<input
			id="build-scrubber"
			class="scrub-input"
			type="range"
			min={SCRUB_MIN}
			max={SCRUB_MAX}
			step="1"
			value={step}
			aria-valuetext={reading.spoken}
			oninput={(event) => scrubber.scrubTo(event.currentTarget.valueAsNumber)}
			onpointerup={() => scrubber.letGo()}
			onpointercancel={() => scrubber.letGo()}
			onblur={() => scrubber.letGo()}
		/>
		<p class="scrub-marks" aria-hidden="true">
			<span class="scrub-mark" style:left="0%">A month out</span>
			<span class="scrub-mark scrub-mark--night" style:left="{along(SCRUB_NIGHT) * 100}%">The night</span>
			<span class="scrub-mark scrub-mark--after" style:left="{along(SCRUB_AFTER) * 100}%">After</span>
		</p>
	</div>
</div>

<style>
	/* A slim strip under the city: the reading on the left, a row of lights for a track on the right. */
	.scrub {
		display: grid;
		grid-template-columns: minmax(10.5rem, auto) 1fr;
		align-items: center;
		gap: 0 28px;
		height: 100%;
		padding: 0 var(--tcz-gutter-wide);
		border-top: 1px solid var(--tcz-edge);
	}

	.scrub-reading {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.scrub-label {
		font-size: 0.82rem;
		font-weight: 700;
		line-height: 1.3;
		color: var(--tcz-text-soft);
	}

	.scrub-now {
		display: flex;
		align-items: baseline;
		gap: 10px;
		margin: 0;
		line-height: 1.3;
		white-space: nowrap;
	}

	.scrub-stamp,
	.scrub-count {
		font-family: var(--tcz-font-data);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	.scrub-stamp {
		font-size: 0.95rem;
		color: var(--tcz-text);
	}

	.scrub-words {
		font-size: 0.78rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.scrub--held .scrub-words {
		color: var(--tcz-text-soft);
	}

	.scrub-track {
		position: relative;
		height: 44px;
	}

	.scrub-lights {
		position: absolute;
		inset: 0 0 14px;
		width: 100%;
		height: 30px;
		overflow: visible;
	}

	/* Each step is a light: lit up to the thumb, dark beyond. The month is LED white, the night sodium (live). */
	.scrub-light {
		fill: var(--tcz-light-dark);
	}

	.scrub-light--on.scrub-light--month {
		fill: var(--tcz-led);
	}

	.scrub-light--on.scrub-light--night {
		fill: var(--tcz-sodium);
	}

	.scrub-light--on.scrub-light--after {
		fill: var(--tcz-slate-bright);
	}

	.scrub-input {
		position: absolute;
		inset: 0 -8px 14px;
		width: calc(100% + 16px);
		height: 30px;
		margin: 0;
		background: transparent;
		cursor: grab;
		appearance: none;
		-webkit-appearance: none;
		/* Sideways drags move the thumb; vertical swipes still scroll the page. */
		touch-action: pan-y;
	}

	.scrub-input:active {
		cursor: grabbing;
	}

	.scrub-input::-webkit-slider-runnable-track {
		height: 30px;
		background: transparent;
	}

	.scrub-input::-moz-range-track {
		height: 30px;
		background: transparent;
	}

	/* The thumb: a city-white light, cut out of the row by a black ring. */
	.scrub-input::-webkit-slider-thumb {
		width: 16px;
		height: 16px;
		margin-top: 7px;
		border: 3px solid var(--tcz-sky);
		border-radius: 50%;
		background: var(--tcz-city);
		-webkit-appearance: none;
		appearance: none;
		transition: transform 0.2s var(--tcz-ease);
	}

	.scrub-input::-moz-range-thumb {
		width: 10px;
		height: 10px;
		border: 3px solid var(--tcz-sky);
		border-radius: 50%;
		background: var(--tcz-city);
		transition: transform 0.2s var(--tcz-ease);
	}

	.scrub-input:hover::-webkit-slider-thumb,
	.scrub-input:active::-webkit-slider-thumb {
		transform: scale(1.25);
	}

	.scrub-input:hover::-moz-range-thumb,
	.scrub-input:active::-moz-range-thumb {
		transform: scale(1.25);
	}

	.scrub-input:focus {
		outline: none;
	}

	.scrub-input:focus-visible::-webkit-slider-thumb {
		outline: 2px solid var(--tcz-city);
		outline-offset: 3px;
	}

	.scrub-input:focus-visible::-moz-range-thumb {
		outline: 2px solid var(--tcz-city);
		outline-offset: 3px;
	}

	.scrub-marks {
		position: absolute;
		inset: auto 0 0;
		height: 14px;
		margin: 0;
		font-size: 0.72rem;
		font-weight: 600;
		line-height: 14px;
		color: var(--tcz-text-faint);
		pointer-events: none;
	}

	.scrub-mark {
		position: absolute;
		top: 0;
		white-space: nowrap;
	}

	.scrub-mark--night,
	.scrub-mark--after {
		transform: translateX(-50%);
	}

	/* Phones: the reading sits above the track, and the marks keep to the month and the night. */
	@media (max-width: 759px) {
		.scrub {
			grid-template-columns: 1fr;
			align-content: center;
			gap: 2px;
			padding: 0 var(--tcz-gutter);
		}

		.scrub-reading {
			flex-direction: row;
			justify-content: space-between;
			align-items: baseline;
		}

		.scrub-track {
			height: 40px;
		}

		.scrub-mark--after {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scrub-input::-webkit-slider-thumb {
			transition: none;
		}

		.scrub-input::-moz-range-thumb {
			transition: none;
		}
	}
</style>
