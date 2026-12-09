<!--
	The TCZ House: the one sodium light that matters, larger than the rest, with a hairline leader up to its label.
	Goes inside <CityLights> (positioned by `x` / `y`, fractions of the field).
	- waiting: one steady light with two hairline rings; the neighbours on the hill are dark.
	- blazing: the party is on. The light doubles in size, its patch of the hill switches on around it,
	  and a ring keeps opening out from it. `isBlazingUp` plays the switch-on the moment it starts.
	- embers: after the party, the light burns low and only a few neighbours are still up.
	Reduced motion shows each state as it ends up, without the sequence.
-->
<script lang="ts">
	import type { HouseLightState } from './cityLitFraction.ts';
	import { houseClusterDots } from './houseCluster.ts';

	interface Props {
		x: number;
		y: number;
		state: HouseLightState;
		/** The words under the name ("Busay, doors", "Live now"). */
		detail: string;
		/** A time after the words, set as a measurement ("7:00 PM"). */
		detailTime?: string | null;
		name?: string;
		/** True for the moment the doors open while you watch. */
		isBlazingUp?: boolean;
		/** How tall the leader line is, in px. */
		leader?: number;
	}

	let {
		x,
		y,
		state,
		detail,
		detailTime = null,
		name = 'The TCZ House',
		isBlazingUp = false,
		leader = 64
	}: Props = $props();

	const neighbours = houseClusterDots();
</script>

<div
	class="house house--{state}"
	class:house--blazing-up={isBlazingUp}
	style:--x={x}
	style:--y={y}
	style:--leader="{leader}px"
>
	{#each neighbours as dot (dot.order)}
		<span
			class="house-neighbour house-neighbour--{dot.tone}"
			class:house-neighbour--late={dot.staysLate}
			style:--dx="{dot.dx}px"
			style:--dy="{dot.dy}px"
			style:--size="{dot.size}px"
			style:--order={dot.order}
			aria-hidden="true"
		></span>
	{/each}
	<span class="house-ring house-ring--outer" aria-hidden="true"></span>
	<span class="house-ring house-ring--inner" aria-hidden="true"></span>
	{#if state === 'blazing'}
		<span class="house-beacon" aria-hidden="true"></span>
	{/if}
	<span class="house-light" aria-hidden="true"></span>
	<!-- The landing page's arrival draws the leader and settles the label (data-arrival-part). -->
	<span class="house-leader" aria-hidden="true" data-arrival-part="house-leader"></span>
	<span class="house-tag" data-arrival-part="house-label">
		<span class="house-name">{name}</span>
		<span class="house-detail">
			{detail}{#if detailTime}<span class="house-detail-time">{detailTime}</span>{/if}
		</span>
	</span>
</div>

<style>
	/* A zero-size anchor at the light's centre; everything is drawn around it. */
	.house {
		position: absolute;
		left: calc(var(--x) * 100%);
		top: calc(var(--y) * 100%);
		width: 0;
		height: 0;
		z-index: 2;
	}

	.house-light,
	.house-ring,
	.house-beacon,
	.house-neighbour {
		position: absolute;
		left: 0;
		top: 0;
		border-radius: 50%;
		transform: translate(-50%, -50%);
	}

	.house-light {
		width: 9px;
		height: 9px;
		background: var(--tcz-sodium);
		transition:
			width 0.6s var(--tcz-ease),
			height 0.6s var(--tcz-ease),
			opacity 0.6s;
	}

	.house-ring {
		border: 1px solid var(--tcz-sodium);
		transition:
			width 0.6s var(--tcz-ease),
			height 0.6s var(--tcz-ease),
			opacity 0.6s;
	}

	.house-ring--inner {
		width: 22px;
		height: 22px;
		opacity: 0.55;
	}

	.house-ring--outer {
		width: 40px;
		height: 40px;
		opacity: 0.22;
	}

	/* The neighbours on the hill: dark until the doors open. */
	.house-neighbour {
		left: var(--dx);
		top: var(--dy);
		width: var(--size);
		height: var(--size);
		background: var(--tcz-light-off);
	}

	/* The leader: a hairline from just above the light up to the label, in a narrow strip of black sky. */
	.house-leader {
		position: absolute;
		left: -4.5px;
		bottom: 14px;
		width: 9px;
		height: var(--house-leader, var(--leader));
		background: var(--tcz-sky);
	}

	.house-leader::after {
		content: '';
		position: absolute;
		inset: 0 4px;
		background: var(--tcz-slate-bright);
	}

	/* The label sits on a patch of black sky with a margin of black around it, so no city light runs into the words. */
	.house-tag {
		position: absolute;
		left: -0.5px;
		bottom: calc(var(--house-leader, var(--leader)) + 14px);
		display: grid;
		gap: 3px;
		padding: 4px 10px 4px 11px;
		border-left: 1px solid var(--tcz-slate-bright);
		background: var(--tcz-sky);
		outline: 8px solid var(--tcz-sky);
		white-space: nowrap;
	}

	.house-name {
		font-size: 0.95rem;
		font-weight: 700;
		line-height: 1.1;
		color: var(--tcz-text);
	}

	.house-detail {
		font-size: 0.82rem;
		font-weight: 600;
		line-height: 1.2;
		color: var(--tcz-sodium);
	}

	/* The time is a measurement: mono, after a real gap. */
	.house-detail-time {
		margin-left: 0.5em;
		font-family: var(--tcz-font-data);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}

	/* Live: the house light at double strength, its rings opened out, the hill around it switched on. */
	.house--blazing .house-light {
		width: 19px;
		height: 19px;
	}

	.house--blazing .house-ring--inner {
		width: 36px;
		height: 36px;
		opacity: 0.85;
	}

	.house--blazing .house-ring--outer {
		width: 64px;
		height: 64px;
		opacity: 0.45;
	}

	.house--blazing .house-neighbour--sodium {
		background: var(--tcz-sodium);
	}

	.house--blazing .house-neighbour--led {
		background: var(--tcz-led);
	}

	.house--blazing .house-tag {
		bottom: calc(var(--house-leader, var(--leader)) + 22px);
	}

	.house--blazing .house-leader {
		bottom: 22px;
	}

	.house--blazing .house-name {
		color: var(--tcz-sodium);
	}

	/* After: burning low, a few neighbours still up. */
	.house--embers .house-light {
		width: 7px;
		height: 7px;
		opacity: 0.6;
	}

	.house--embers .house-ring {
		opacity: 0.12;
	}

	.house--embers .house-neighbour--late {
		background: var(--tcz-sodium);
		opacity: 0.6;
	}

	.house--embers .house-detail {
		color: var(--tcz-text-soft);
	}

	.house-beacon {
		width: 36px;
		height: 36px;
		border: 1px solid var(--tcz-sodium);
		opacity: 0;
	}

	@media (prefers-reduced-motion: no-preference) {
		/* A slow, steady beat while the party is on: a ring opens out from the house and fades. */
		.house-beacon {
			animation: beacon 3.2s cubic-bezier(0.2, 0.6, 0.3, 1) infinite;
		}

		/* The moment the doors open: the house strikes, stutters and holds... */
		.house--blazing-up .house-light {
			animation: blaze-up 1.8s steps(1, end) both;
		}

		/* ...then the neighbours come on around it, one after another. */
		.house--blazing-up .house-neighbour {
			animation: neighbour-on 0.5s steps(1, end) calc(0.5s + var(--order) * 0.11s) both;
		}

		.house--waiting .house-light {
			animation: house-hum 5.4s linear 2s infinite;
		}
	}

	@keyframes beacon {
		0% {
			opacity: 0.8;
			width: 36px;
			height: 36px;
		}
		100% {
			opacity: 0;
			width: 150px;
			height: 150px;
		}
	}

	@keyframes blaze-up {
		0% {
			opacity: 0.2;
			width: 9px;
			height: 9px;
		}
		12% {
			opacity: 1;
		}
		20% {
			opacity: 0.35;
		}
		34% {
			opacity: 1;
			width: 19px;
			height: 19px;
		}
		100% {
			opacity: 1;
		}
	}

	@keyframes neighbour-on {
		0% {
			background: var(--tcz-light-off);
		}
		30% {
			background: var(--tcz-light-off);
		}
	}

	/* The waiting house light breathes a touch, like a lamp on a long cable. Not a pulse: a hum. */
	@keyframes house-hum {
		0%,
		100% {
			opacity: 1;
		}
		48% {
			opacity: 1;
		}
		52% {
			opacity: 0.72;
		}
		56% {
			opacity: 1;
		}
	}
</style>
