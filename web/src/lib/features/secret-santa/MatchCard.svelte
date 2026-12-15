<!--
	Your match, face down: the city from Busay with one big star breathing over it, rings going out from it and a
	finger tapping under it, so it reads as "press me" without a word. Click it or hold it: the star charges, the city
	brightens, and the card turns over to the person you're buying for.
	- Scrolling past with a finger on the card doesn't open it (the browser cancels the press).
	- Reduced motion: one press turns it over at once.
	Revealed stays revealed while you move around the app (santaRevealMemory), until you hide it or refresh.
-->
<script lang="ts">
	import { santaRevealMemory } from '#lib/app/appState.svelte.ts';
	import Icon from '#lib/components/icons/Icon.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import CityPhoto from './CityPhoto.svelte';
	import { chargeAfter, isCharged } from './matchCharge.ts';

	let { match }: { match: Participant } = $props();

	let charge = $state(0);
	let isCharging = $state(false);
	let frame = 0;

	const isRevealed = $derived(santaRevealMemory.isRevealed);

	function start() {
		if (isRevealed || isCharging) {
			return;
		}
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			reveal();
			return;
		}
		isCharging = true;
		const startedAt = performance.now();
		const tick = (now: number) => {
			charge = chargeAfter(now - startedAt);
			if (isCharged(now - startedAt)) {
				reveal();
			} else {
				frame = requestAnimationFrame(tick);
			}
		};
		frame = requestAnimationFrame(tick);
	}

	function stop() {
		cancelAnimationFrame(frame);
		isCharging = false;
		charge = 0;
	}

	function reveal() {
		stop();
		santaRevealMemory.isRevealed = true;
	}

	function onPointerDown(event: PointerEvent) {
		if (event.button === 0) {
			start();
		}
	}

	// Leaving the page mid-charge mustn't reveal anything later.
	$effect(() => () => cancelAnimationFrame(frame));
</script>

<div class="card" class:card--charging={isCharging} class:card--open={isRevealed} style:--charge={charge}>
	<div class="card-turn">
		<button
			type="button"
			class="face front"
			aria-label="Reveal who you're buying for"
			disabled={isRevealed}
			onpointerdown={onPointerDown}
			onpointercancel={stop}
			onclick={start}
			oncontextmenu={(event) => event.preventDefault()}
		>
			<CityPhoto />
			<span class="star" aria-hidden="true">
				<span class="ripple"></span>
				<span class="ripple ripple--late"></span>
				<span class="bloom"></span>
				<span class="rays"></span>
				<span class="rays rays--turned"></span>
				<span class="core"></span>
			</span>
			<span class="finger" aria-hidden="true"><Icon name="pointer" size={34} /></span>
		</button>

		<div class="face back" aria-live="polite">
			{#if isRevealed}
				<PersonAvatar person={match} size="190px" lit />
				<p class="who">
					<span class="who-label">You're buying for</span>
					<span class="who-name">{match.tag}</span>
					<span class="who-full">{match.fullName}</span>
				</p>
			{/if}
		</div>
	</div>
</div>

<style>
	.card {
		width: 100%;
		aspect-ratio: 5 / 7;
		perspective: 1400px;
	}

	.card-turn {
		position: relative;
		width: 100%;
		height: 100%;
		transform-style: preserve-3d;
	}

	.card--open .card-turn {
		transform: rotateY(180deg);
	}

	.face {
		position: absolute;
		inset: 0;
		overflow: hidden;
		border-radius: var(--tcz-radius);
		background: var(--tcz-sky);
		backface-visibility: hidden;
	}

	/* The whole front is the button, edged and lit in sodium: the one warm, glowing thing on the page. */
	.front {
		width: 100%;
		padding: 0;
		border: 1px solid var(--tcz-sodium);
		box-shadow: 0 0 calc(28px + 60px * var(--charge)) color-mix(in srgb, var(--tcz-sodium) 34%, transparent);
		color: #fff;
		cursor: pointer;
		touch-action: pan-y;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
	}

	.front:focus-visible {
		outline: 2px solid var(--tcz-city);
		outline-offset: 4px;
	}

	.front > :global(picture) {
		filter: brightness(calc(0.55 + 0.9 * var(--charge)));
	}

	.star {
		position: absolute;
		left: 50%;
		top: 44%;
		width: 0;
		height: 0;
		scale: calc(1 + 1.1 * var(--charge));
	}

	.star > * {
		position: absolute;
		translate: -50% -50%;
		border-radius: 50%;
	}

	.core {
		width: 26px;
		height: 26px;
		background: radial-gradient(closest-side, #fff 45%, transparent);
	}

	.bloom {
		width: 250px;
		height: 250px;
		background: radial-gradient(
			closest-side,
			color-mix(in srgb, var(--tcz-sodium) 95%, #fff) 5%,
			color-mix(in srgb, var(--tcz-sodium) 55%, transparent) 22%,
			color-mix(in srgb, var(--tcz-sodium) 18%, transparent) 55%,
			transparent
		);
	}

	.rays {
		width: 320px;
		height: 320px;
		background:
			radial-gradient(50% 2.5px at 50% 50%, #fff, var(--tcz-sodium) 45%, transparent),
			radial-gradient(2.5px 50% at 50% 50%, #fff, var(--tcz-sodium) 45%, transparent);
	}

	.rays--turned {
		width: 150px;
		height: 150px;
		rotate: 45deg;
		opacity: 0.75;
	}

	.ripple {
		width: 110px;
		height: 110px;
		border: 2px solid var(--tcz-sodium);
		opacity: 0.6;
	}

	.ripple--late {
		width: 170px;
		height: 170px;
		opacity: 0.3;
	}

	/* The fingertip points at the star's middle. */
	.finger {
		position: absolute;
		left: calc(50% - 8px);
		top: calc(44% + 14px);
		filter: drop-shadow(0 2px 6px #000);
	}

	.card--charging .finger {
		opacity: 0;
	}

	.back {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 28px;
		padding: 24px;
		border: 1px solid var(--tcz-sodium);
		text-align: center;
		transform: rotateY(180deg);
	}

	.who {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
	}

	.who-label,
	.who-full {
		font-size: 1rem;
		font-weight: 600;
		color: var(--tcz-text-soft);
	}

	.who-name {
		font-size: clamp(2.4rem, 9vw, 3.2rem);
		font-weight: 800;
		line-height: 0.95;
		letter-spacing: -0.03em;
		text-wrap: balance;
		color: var(--tcz-sodium);
	}

	@media (prefers-reduced-motion: no-preference) {
		.card-turn {
			transition: transform 0.9s var(--tcz-ease);
		}

		.finger {
			animation: finger-tap 2.2s var(--tcz-ease) infinite;
		}

		.bloom,
		.rays {
			animation: star-breath 2.2s ease-in-out infinite;
		}

		.ripple {
			width: 250px;
			height: 250px;
			animation: ripple-out 2.2s ease-out infinite;
		}

		.ripple--late {
			animation-delay: 0.35s;
		}

		.front:hover .star {
			scale: calc(1.15 + 1.1 * var(--charge));
		}
	}

	/* The tap lands a third of the way in: the finger presses, the star flares, and the rings go out from it. */
	@keyframes finger-tap {
		0%,
		60%,
		100% {
			transform: translate(10px, 16px);
		}
		30% {
			transform: none;
		}
	}

	@keyframes star-breath {
		0%,
		25%,
		100% {
			scale: 0.82;
			opacity: 0.8;
		}
		38% {
			scale: 1.1;
			opacity: 1;
		}
	}

	@keyframes ripple-out {
		0%,
		30% {
			scale: 0.1;
			opacity: 0;
		}
		34% {
			opacity: 0.9;
		}
		100% {
			scale: 1;
			opacity: 0;
		}
	}
</style>
