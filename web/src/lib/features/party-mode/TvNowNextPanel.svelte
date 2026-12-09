<!--
	TV panel: what's on now and what's next, or the before/after line.
	What's on now is the one sodium headline on the wall, with a sodium light on its own line (no label above it).
	"Up next" is a ring waiting to switch on, its time set as one mono unit, a hairline, then the title.
-->
<script lang="ts">
	import Badge from '#lib/components/Badge.svelte';
	import type { PartyPhase } from '#lib/features/party/partyPhase.ts';
	import type { ProgramSnapshot } from '#lib/features/events/programSnapshot.ts';
	import { time } from '#lib/shared/time/partyTime.ts';

	interface Props {
		phase: PartyPhase;
		snapshot: ProgramSnapshot;
	}

	let { phase, snapshot }: Props = $props();
</script>

{#snippet nextLine(label: string, startsAt: number, title: string)}
	<p class="tv-next">
		<Badge tone="next">{label}</Badge>
		<span class="tv-next-time data">{time(startsAt)}</span>
		<span class="tv-next-title">{title}</span>
	</p>
{/snippet}

{#if phase === 'Before'}
	<h2 class="tv-headline">Doors open soon.</h2>
	<p class="tv-signpost">The lights are coming on across the city</p>
	{#if snapshot.next}
		{@render nextLine('First up', snapshot.next.startsAt, snapshot.next.title)}
	{/if}
{:else if phase === 'Live'}
	{#if snapshot.current}
		<h2 class="tv-headline tv-headline--now">
			<span class="tv-live-light" aria-hidden="true"></span>
			<span class="visually-hidden">Happening now:</span>
			{snapshot.current.title}
		</h2>
		{#if snapshot.current.agenda}<p class="tv-sub">{snapshot.current.agenda}</p>{/if}
	{:else}
		<h2 class="tv-headline">Mingle a little.</h2>
	{/if}
	{#if snapshot.next}
		{@render nextLine('Up next', snapshot.next.startsAt, snapshot.next.title)}
	{/if}
{:else}
	<h2 class="tv-headline">That's a wrap.</h2>
	<p class="tv-sub">Thanks for coming to TheChristmasZone. Get home safe.</p>
{/if}
