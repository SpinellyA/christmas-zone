<!-- The two Secret Santa dates, set as credits under a hairline: the draw (wishlists lock then) and the exchange. -->
<script lang="ts">
	import Icon from '#lib/components/icons/Icon.svelte';
	import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
	import { shortDate, time, type Instant } from '#lib/shared/time/partyTime.ts';
	import { santaKeyDatesOf } from './santaPageText.ts';

	interface Props {
		party: PartyDetails;
		drawAt: Instant;
		now: Instant;
	}

	let { party, drawAt, now }: Props = $props();
</script>

<dl class="credits santa-dates">
	{#each santaKeyDatesOf(party, drawAt) as date (date.label)}
		{@const isPast = date.at <= now}
		<div class:santa-date--past={isPast}>
			<dt>{date.label}</dt>
			<dd class="data">
				{shortDate(date.at)}, {time(date.at)}
				{#if isPast}
					<span class="santa-date-check"><Icon name="check" size={16} /></span>
					<span class="visually-hidden">(done)</span>
				{/if}
			</dd>
		</div>
	{/each}
</dl>

<style>
	.santa-dates {
		--credit-columns: 2;
		margin-top: 36px;
	}

	.santa-dates dd {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: clamp(1rem, 3vw, 1.2rem);
	}

	.santa-date--past dd {
		color: var(--tcz-text-faint);
	}

	.santa-date-check {
		display: inline-flex;
		color: var(--tcz-led);
	}
</style>
