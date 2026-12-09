<!--
	An amount in pesos, set like a measurement: Overpass Mono with tabular figures, the ₱ sign included (Overpass Mono
	has the peso sign in its Latin Extended part, which the font files load when it appears). `size` scales it from
	a list figure up to "your number".
-->
<script lang="ts">
	import { pesos } from '#lib/features/tab/pesos.ts';

	interface Props {
		amount: number;
		size?: 'small' | 'medium' | 'large' | 'huge';
		/** Off the tab (waived): drawn struck through and faint. */
		struck?: boolean;
		class?: string;
	}

	let { amount, size = 'medium', struck = false, class: className = '' }: Props = $props();
</script>

<span class="money money--{size} {className}" class:money--struck={struck}
	>{#if amount < 0}<span class="money-minus">−</span>{/if}<span class="money-sign">₱</span>{pesos(Math.abs(amount))}</span
>

<style>
	.money {
		font-family: var(--tcz-font-data);
		font-variant-numeric: tabular-nums;
		font-weight: 500;
		letter-spacing: 0;
		white-space: nowrap;
	}

	.money--small {
		font-size: 0.92rem;
	}

	.money--medium {
		font-size: 1.05rem;
	}

	.money--large {
		font-size: clamp(1.5rem, 4.4vw, 2rem);
		line-height: 1;
	}

	.money--huge {
		font-size: clamp(3rem, 13vw, 5.2rem);
		font-weight: 500;
		line-height: 0.95;
		letter-spacing: -0.02em;
	}

	/* The sign sits a touch lighter than the digits, so the figure leads. */
	.money-sign {
		margin-right: 0.04em;
		color: var(--tcz-text-soft);
	}

	.money--struck {
		color: var(--tcz-text-faint);
		text-decoration: line-through;
		text-decoration-color: var(--tcz-slate-bright);
		text-decoration-thickness: 1px;
	}
</style>
