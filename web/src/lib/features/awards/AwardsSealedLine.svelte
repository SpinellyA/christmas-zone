<!--
	Before the ceremony: one dark light for each award, strung on a hairline, all waiting to switch on together.
	The time they switch on is set at the end of the wire.
-->
<script lang="ts">
	import { time, type Instant } from '#lib/shared/time/partyTime.ts';

	interface Props {
		count: number;
		revealAt: Instant;
	}

	let { count, revealAt }: Props = $props();
</script>

<div class="sealed" role="img" aria-label="{count} awards, sealed until {time(revealAt)}.">
	<span class="sealed-wire" aria-hidden="true">
		{#each { length: count }, index (index)}
			<span class="sealed-light"></span>
		{/each}
	</span>
	<span class="sealed-when" aria-hidden="true">
		<span class="sealed-label">Sealed until</span>
		<span class="sealed-time data">{time(revealAt)}</span>
	</span>
</div>

<style>
	.sealed {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 16px 28px;
	}

	/* The lights hang on a hairline that runs the full length of the string. */
	.sealed-wire {
		position: relative;
		display: flex;
		flex: 1 1 260px;
		justify-content: space-between;
		align-items: center;
		max-width: 520px;
		height: 24px;
	}

	.sealed-wire::before {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 50%;
		height: 1px;
		background: var(--tcz-edge);
	}

	.sealed-light {
		position: relative;
		width: 13px;
		height: 13px;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: 50%;
		background: var(--tcz-sky);
	}

	.sealed-light::after {
		content: '';
		position: absolute;
		inset: 3px;
		border-radius: 50%;
		background: var(--tcz-light-off);
	}

	.sealed-when {
		display: grid;
		gap: 2px;
	}

	.sealed-label {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.sealed-time {
		font-size: clamp(1.6rem, 5vw, 2.2rem);
		font-weight: 500;
		line-height: 1;
	}
</style>
