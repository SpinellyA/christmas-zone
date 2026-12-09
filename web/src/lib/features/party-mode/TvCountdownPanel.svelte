<!-- TV panel: the countdown to the next thing on the program (before the party, the doors). -->
<script lang="ts">
	import NightCountdown from '#lib/components/NightCountdown.svelte';
	import { countdownUntil } from '#lib/features/party/countdown.ts';
	import type { ProgramSnapshot } from '#lib/features/events/programSnapshot.ts';
	import { DAY } from '#lib/shared/time/duration.ts';
	import { time, ZONE_LABEL, type Instant } from '#lib/shared/time/partyTime.ts';

	interface Props {
		snapshot: ProgramSnapshot;
		now: Instant;
	}

	let { snapshot, now }: Props = $props();

	const target = $derived(snapshot.next);
</script>

{#if target}
	<h2 class="tv-headline tv-countdown-title">Until {target.title}</h2>
	<p class="tv-signpost">Starts at {time(target.startsAt)} {ZONE_LABEL}</p>
	<div class="tv-countdown">
		<NightCountdown
			value={countdownUntil(now, target.startsAt)}
			size="large"
			hideDays={target.startsAt - now < DAY}
		/>
	</div>
{:else}
	<h2 class="tv-headline">Nothing left on the clock.</h2>
	<p class="tv-sub">Every event has started. Enjoy the rest of the night.</p>
{/if}

<style>
	.tv-countdown-title {
		font-size: 3.4em;
		max-width: 20ch;
	}

	.tv-countdown {
		margin: 1.1em 0 0;
	}
</style>
