<!--
	The countdown: days, hours, minutes and seconds in tabular mono figures, split by slate hairlines.
	- size "small" (landing page): set small and precise beside the date.
	- size "large" (TV): em-sized, so it scales with the TV's root font size.
	A digit that changes switches on like a light (a quick strike, no slide). In the last minute the seconds turn
	sodium: the party is about to be live.
-->
<script lang="ts">
	import type { Countdown } from '#lib/features/party/countdown.ts';
	import { countdownSpokenLabel, countdownUnits } from '#lib/features/party/countdownUnits.ts';

	interface Props {
		value: Countdown;
		size?: 'small' | 'large';
		hideDays?: boolean;
	}

	let { value, size = 'small', hideDays = false }: Props = $props();

	const units = $derived(countdownUnits(value, hideDays));
</script>

<div class="countdown countdown--{size}" role="timer" aria-label={countdownSpokenLabel(value)}>
	{#each units as unit (unit.label)}
		<div class="countdown-unit" class:countdown-unit--urgent={unit.isUrgent} aria-hidden="true">
			<span class="countdown-digits">
				{#each unit.digits.split('') as digit, position (position)}
					{#key digit}
						<span class="countdown-digit">{digit}</span>
					{/key}
				{/each}
			</span>
			<span class="countdown-label">{unit.label}</span>
		</div>
	{/each}
</div>

<style>
	.countdown {
		display: inline-grid;
		grid-auto-columns: auto;
		grid-auto-flow: column;
	}

	.countdown-unit {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 0 clamp(12px, 2vw, 20px);
	}

	.countdown-unit:first-child {
		padding-left: 0;
	}

	.countdown-unit + .countdown-unit {
		border-left: 1px solid var(--tcz-edge);
	}

	.countdown-digits {
		display: flex;
		font-family: var(--tcz-font-data);
		font-variant-numeric: tabular-nums;
		font-size: clamp(1.5rem, 4.4vw, 2rem);
		font-weight: 500;
		line-height: 1;
		color: var(--tcz-text);
	}

	.countdown-label {
		font-size: 0.78rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.countdown-unit--urgent .countdown-digits {
		color: var(--tcz-sodium);
	}

	@media (prefers-reduced-motion: no-preference) {
		.countdown-digit {
			animation: digit-on 0.36s steps(1, end);
		}
	}

	@keyframes digit-on {
		0% {
			opacity: 0.25;
		}
		30% {
			opacity: 1;
		}
		55% {
			opacity: 0.55;
		}
		100% {
			opacity: 1;
		}
	}

	/* Party Mode: readable from across the room. */
	.countdown--large .countdown-unit {
		gap: 0.3em;
		padding: 0 1.2em;
	}

	.countdown--large .countdown-unit:first-child {
		padding-left: 0;
	}

	.countdown--large .countdown-digits {
		font-size: 6em;
	}

	.countdown--large .countdown-label {
		font-size: 1.1em;
	}
</style>
