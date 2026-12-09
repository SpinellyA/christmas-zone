<!--
	The fixed right third of the TV: the wordmark, the party clock, and where the personal-link QR code will go.
	What's on now lives in the big headline on the left, so it isn't repeated here.
-->
<script lang="ts">
	import Wordmark from '#lib/components/Wordmark.svelte';
	import {
		dayAndDate,
		timeWithSeconds,
		ZONE_LABEL,
		type Instant
	} from '#lib/shared/time/partyTime.ts';

	interface Props {
		now: Instant;
	}

	let { now }: Props = $props();
</script>

<aside class="tv-side" aria-label="Party clock">
	<Wordmark />
	<div class="tv-clock">
		<span class="tv-clock-time data">{timeWithSeconds(now)}</span>
		<span class="tv-clock-zone">
			{dayAndDate(now)}<span class="tv-clock-sep" aria-hidden="true"></span><span
				class="visually-hidden"
			>
				,&nbsp;
			</span>{ZONE_LABEL}
		</span>
	</div>

	<!-- There's no deployed address yet, so there's no code to scan: just an honest line saying where it goes. -->
	<p class="tv-link-note">
		<span class="tv-link-title">Your personal link</span>
		<span class="tv-link-detail">A QR code goes here once the site is live.</span>
	</p>
</aside>

<style>
	/* A column set off by one hairline, not a box. */
	.tv-side {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		gap: 1.5em;
		min-height: 0;
		padding: 0.2em 0 1.1em 1.8em;
		border-left: 1px solid var(--tcz-edge);
		/* The wordmark reads its size from here, so it scales with the TV. */
		--wordmark-size: 1.5em;
	}

	.tv-clock {
		display: flex;
		flex-direction: column;
		gap: 0.4em;
	}

	.tv-clock-time {
		font-size: 2.5em;
		font-weight: 500;
		line-height: 1;
		white-space: nowrap;
		color: var(--tcz-text);
	}

	.tv-clock-zone {
		display: flex;
		align-items: center;
		font-size: 0.95em;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	/* The separator is a small light with real space either side (Overpass's middle dot eats the space after it). */
	.tv-clock-sep {
		width: 0.28em;
		height: 0.28em;
		margin: 0 0.6em;
		border-radius: 50%;
		background: var(--tcz-text-faint);
	}

	.tv-link-note {
		display: grid;
		gap: 0.25em;
		margin: auto 0 0;
		padding-top: 1.2em;
		border-top: 1px dashed var(--tcz-edge);
	}

	.tv-link-title {
		font-size: 1em;
		font-weight: 800;
		line-height: 1.2;
	}

	.tv-link-detail {
		font-size: 0.85em;
		color: var(--tcz-text-faint);
	}

	@media (max-width: 900px) {
		.tv-side {
			padding: 1.6em 0 0;
			border-left: 0;
			border-top: 1px solid var(--tcz-edge);
		}
	}
</style>
