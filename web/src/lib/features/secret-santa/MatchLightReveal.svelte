<!--
	The signature reveal: your match is one light somewhere in a dark city. Press and hold (mouse, finger, or Enter /
	Space), and the city switches on around you while a hairline ring closes around that one light. When every light
	is on, theirs strikes sodium, their name comes up on a leader, and their photo appears beside their name. Let go early and the city goes dark again.
	Reduced motion: one press reveals it straight away, with no sweep.
	Revealed stays revealed while you move around the app (santaRevealMemory), until you hide it or refresh.
-->
<script lang="ts">
	import { santaRevealMemory } from '#lib/app/appState.svelte.ts';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import CityLights from '#lib/features/city-lights/CityLights.svelte';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import { DARK_CITY, holdLitFraction, holdProgress, isHoldComplete } from './matchLightHold.ts';

	interface Props {
		match: Participant;
	}

	let { match }: Props = $props();

	/** Where the match's light sits in this little view of the city. The same for everyone, so it gives nothing away. */
	const SPOT = { x: 0.62, y: 0.58 };
	/** The circumference of the progress ring (r = 20). */
	const RING = 2 * Math.PI * 20;

	let heldMs = $state(0);
	let isHolding = $state(false);
	let frame = 0;
	let holdStartedAt = 0;

	const isRevealed = $derived(santaRevealMemory.isRevealed);
	const lit = $derived(isRevealed ? 1 : isHolding ? holdLitFraction(heldMs) : DARK_CITY);
	const progress = $derived(isHolding ? holdProgress(heldMs) : 0);

	function prefersReducedMotion(): boolean {
		return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	}

	function startHold() {
		if (isRevealed || isHolding) {
			return;
		}
		if (prefersReducedMotion()) {
			reveal();
			return;
		}
		isHolding = true;
		heldMs = 0;
		holdStartedAt = performance.now();
		frame = requestAnimationFrame(tick);
	}

	function tick(now: number) {
		heldMs = now - holdStartedAt;
		if (isHoldComplete(heldMs)) {
			reveal();
			return;
		}
		frame = requestAnimationFrame(tick);
	}

	function cancelHold() {
		cancelAnimationFrame(frame);
		isHolding = false;
		heldMs = 0;
	}

	function reveal() {
		cancelAnimationFrame(frame);
		isHolding = false;
		santaRevealMemory.isRevealed = true;
	}

	function onPointerDown(event: PointerEvent) {
		if (event.button !== 0) {
			return;
		}
		// Keep the gesture even if the finger drifts a little off the button.
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		startHold();
	}

	function isHoldKey(event: KeyboardEvent): boolean {
		return event.key === 'Enter' || event.key === ' ';
	}

	function onKeyDown(event: KeyboardEvent) {
		if (!isHoldKey(event)) {
			return;
		}
		event.preventDefault();
		if (!event.repeat) {
			startHold();
		}
	}

	function onKeyUp(event: KeyboardEvent) {
		if (isHoldKey(event)) {
			event.preventDefault();
			cancelHold();
		}
	}

	// Leaving the page mid-hold mustn't reveal anything later.
	$effect(() => () => cancelAnimationFrame(frame));
</script>

<div class="reveal-stage">
	<div class="reveal" class:reveal--revealed={isRevealed}>
		<header class="reveal-top">
			<span>Secret Santa</span>
			<span>For your eyes only</span>
		</header>

		<div class="reveal-view">
			<CityLights seed="santa-reveal" count={170} {lit} withShore={false} switchSpread={0}>
				<span class="match-spot" style:--x={SPOT.x} style:--y={SPOT.y} aria-hidden="true">
					<svg class="match-ring" viewBox="0 0 48 48">
						<circle class="match-ring-track" cx="24" cy="24" r="20" />
						<circle
							class="match-ring-fill"
							cx="24"
							cy="24"
							r="20"
							stroke-dasharray={RING}
							stroke-dashoffset={RING * (1 - progress)}
						/>
					</svg>
					<span class="match-light"></span>
					{#if isRevealed}
						<span class="match-leader"></span>
						<span class="match-tag">{match.tag}</span>
					{/if}
				</span>
			</CityLights>

			{#if !isRevealed}
				<button
					type="button"
					class="reveal-press"
					class:reveal-press--holding={isHolding}
					aria-label="Press and hold to switch on your Secret Santa match's light"
					onpointerdown={onPointerDown}
					onpointerup={cancelHold}
					onpointercancel={cancelHold}
					onlostpointercapture={cancelHold}
					onkeydown={onKeyDown}
					onkeyup={onKeyUp}
					onblur={cancelHold}
					oncontextmenu={(event) => event.preventDefault()}
				></button>
			{/if}
		</div>

		<div class="reveal-words" aria-live="polite">
			{#if isRevealed}
				<!-- "Yours" is the sodium name and the sodium ring round their photo; no label sits above it. -->
				<span class="reveal-who">
					<PersonAvatar person={match} size="56px" lit />
					<span class="reveal-who-text">
						<span class="reveal-name">
							<span class="visually-hidden">You're buying for </span>{match.tag}
						</span>
						<span class="reveal-nickname">{match.fullName}</span>
					</span>
				</span>
			{:else}
				<span class="reveal-secret">One of these lights is yours to buy for.</span>
				<span class="reveal-hint">
					<Icon name="pointer" size={16} />
					<span class="reveal-hint-motion">
						{isHolding ? 'Keep holding…' : 'Press and hold the city to switch their light on'}
					</span>
					<span class="reveal-hint-still">Press the city to switch their light on</span>
				</span>
			{/if}
		</div>
	</div>

	<div class="reveal-actions">
		{#if isRevealed}
			<Button
				variant="text"
				startIcon="eye-off"
				onclick={() => (santaRevealMemory.isRevealed = false)}
			>
				Hide again
			</Button>
		{/if}
	</div>
</div>

<style>
	.reveal-stage {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	/* A tall black plate with a hairline edge, the same proportions as a player card. */
	.reveal {
		display: flex;
		flex-direction: column;
		width: min(100%, 360px);
		aspect-ratio: 5 / 7;
		padding: 16px 20px 22px;
		overflow: clip;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: var(--tcz-radius);
		background: var(--tcz-sky);
		transition: border-color 0.6s var(--tcz-ease);
	}

	/* Once it's on, the card is yours: its edge turns sodium. */
	.reveal--revealed {
		border-color: var(--tcz-sodium);
	}

	.reveal-top {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		font-size: 0.72rem;
		color: var(--tcz-text-faint);
	}

	/* The slice of the city, edge to edge, between two hairlines. The whole slice is the thing you press. */
	.reveal-view {
		position: relative;
		flex: 1;
		min-height: 0;
		margin: 14px -20px 0;
		border-block: 1px solid var(--tcz-edge);
	}

	.reveal-view > :global(.city) {
		position: absolute;
		inset: 0;
	}

	.reveal-press {
		position: absolute;
		inset: 0;
		z-index: 3;
		width: 100%;
		padding: 0;
		border: 0;
		background: transparent;
		cursor: pointer;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
	}

	.reveal-press:focus-visible {
		outline: 2px solid var(--tcz-city);
		outline-offset: -4px;
		border-radius: 0;
	}

	/* The match's light: a zero-size anchor with the ring and the light drawn around it. */
	.match-spot {
		position: absolute;
		left: calc(var(--x) * 100%);
		top: calc(var(--y) * 100%);
		z-index: 2;
		width: 0;
		height: 0;
	}

	.match-ring,
	.match-light {
		position: absolute;
		left: 0;
		top: 0;
		transform: translate(-50%, -50%);
	}

	.match-ring {
		width: 48px;
		max-width: none;
		height: 48px;
		overflow: visible;
	}

	.match-ring-track,
	.match-ring-fill {
		fill: none;
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}

	/* Before: a faint ring marks where to look. */
	.match-ring-track {
		stroke: var(--tcz-slate-bright);
	}

	/* While you hold, a city-white ring closes around the light, starting at twelve o'clock. */
	.match-ring-fill {
		stroke: var(--tcz-city);
		transform: rotate(-90deg);
		transform-box: fill-box;
		transform-origin: center;
	}

	.match-light {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--tcz-light-off);
	}

	.reveal--revealed .match-ring-track {
		stroke: var(--tcz-sodium);
		stroke-dasharray: none;
		opacity: 0.6;
	}

	.reveal--revealed .match-ring-fill {
		opacity: 0;
	}

	.reveal--revealed .match-light {
		width: 13px;
		height: 13px;
		background: var(--tcz-sodium);
	}

	/* Their name on a hairline leader above the light, on a patch of black so the city never runs through it. */
	.match-leader {
		position: absolute;
		left: -0.5px;
		bottom: 26px;
		width: 1px;
		height: 30px;
		background: var(--tcz-slate-bright);
	}

	.match-tag {
		position: absolute;
		left: -0.5px;
		bottom: 56px;
		padding: 3px 8px 2px 9px;
		border-left: 1px solid var(--tcz-slate-bright);
		background: var(--tcz-sky);
		font-size: 0.95rem;
		font-weight: 800;
		line-height: 1;
		white-space: nowrap;
		color: var(--tcz-sodium);
	}

	.reveal-words {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-height: 7.4rem;
		padding-top: 18px;
	}

	.reveal-secret {
		max-width: 16ch;
		font-size: 1.55rem;
		font-weight: 800;
		line-height: 1.1;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	.reveal-hint {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 10px;
		font-size: 0.88rem;
		font-weight: 600;
		color: var(--tcz-text-soft);
	}

	.reveal-hint-still {
		display: none;
	}

	.reveal-name {
		color: var(--tcz-sodium);
		font-size: clamp(2rem, 8.4vw, 2.6rem);
		font-weight: 800;
		line-height: 0.95;
		letter-spacing: -0.035em;
		text-wrap: balance;
	}

	/* Their photo beside their name and full name. */
	.reveal-who {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	.reveal-who-text {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}

	.reveal-nickname {
		font-size: 1.1rem;
		font-weight: 600;
		color: var(--tcz-text-soft);
	}

	.reveal-actions {
		display: flex;
		justify-content: center;
		min-height: 44px;
		margin-top: 14px;
	}

	@media (prefers-reduced-motion: no-preference) {
		/* The moment it's on: the light strikes, stutters and holds, and the name comes up after it. */
		.reveal--revealed .match-light {
			animation: match-strike 1.1s steps(1, end) both;
		}

		.reveal--revealed .match-tag,
		.reveal--revealed .match-leader,
		.reveal--revealed .reveal-words > * {
			animation: words-in 0.6s var(--tcz-ease) 0.45s both;
		}
	}

	@keyframes match-strike {
		0% {
			opacity: 0.2;
		}
		14% {
			opacity: 1;
		}
		24% {
			opacity: 0.3;
		}
		38% {
			opacity: 1;
		}
	}

	@keyframes words-in {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
	}

	/* Reduced motion: one press does it, so the hint says so. */
	@media (prefers-reduced-motion: reduce) {
		.reveal-hint-motion {
			display: none;
		}

		.reveal-hint-still {
			display: inline;
		}
	}
</style>
