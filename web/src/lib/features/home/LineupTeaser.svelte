<!--
	The running order of the night, as a string of lights: each line switches on as the night reaches it,
	the one happening now in sodium. The full program (with rules) is for guests.
-->
<script lang="ts">
	import { liveClock } from '#lib/app/appState.svelte.ts';
	import Icon from '#lib/components/icons/Icon.svelte';
	import { isoInManila, time } from '#lib/shared/time/partyTime.ts';
	import { lineupLightsAt } from './lineupLights.ts';
	import type { LineupMoment } from './lineupMoments.ts';

	interface Props {
		moments: readonly LineupMoment[];
		partyEndsAt: number;
		isSignedIn: boolean;
	}

	let { moments, partyEndsAt, isSignedIn }: Props = $props();

	const lights = $derived(lineupLightsAt(moments, liveClock.now, partyEndsAt));
</script>

<section class="landing-section lineup" aria-labelledby="lineup-title">
	<div class="landing-wrap lineup-layout">
		<div class="lineup-intro">
			<h2 id="lineup-title" class="landing-title">The night</h2>
			<p class="landing-lede">
				Dinner, games, gifts, and a toast at midnight. Points for every game, and a champion by the
				end.
			</p>
			{#if isSignedIn}
				<a href="/program" class="link-row lineup-link">
					Open the program <Icon name="arrow-right" />
				</a>
			{/if}
		</div>
		<ol class="lineup-list">
			{#each moments as moment, index (moment.at)}
				<li class="lineup-row lineup-row--{lights[index]}">
					<time class="lineup-time data" datetime={isoInManila(moment.at)}>
						{time(moment.at)}
					</time>
					<span class="lineup-light" aria-hidden="true"></span>
					<span>
						<span class="lineup-title">{moment.title}</span>
						{#if lights[index] === 'now'}<span class="visually-hidden"> (happening now)</span>{/if}
						{#if moment.detail}
							<span class="lineup-detail">{moment.detail}</span>
						{/if}
					</span>
				</li>
			{/each}
		</ol>
	</div>
</section>

<style>
	/* Phones: title, then the list. From 900px: the title stays put on the left while the night scrolls by. */
	.lineup-layout {
		display: grid;
		gap: 40px;
	}

	@media (min-width: 900px) {
		.lineup-layout {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			gap: 72px;
			align-items: start;
		}

		.lineup-intro {
			position: sticky;
			top: calc(var(--tcz-top-bar) + 32px);
		}
	}

	.lineup-link {
		margin-top: 24px;
	}

	.lineup-list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Time, a light on a vertical hairline (the wire), then the title. */
	.lineup-row {
		position: relative;
		display: grid;
		grid-template-columns: 5.2rem 14px minmax(0, 1fr);
		gap: 14px;
		align-items: baseline;
		padding: 18px 0;
	}

	@media (min-width: 640px) {
		.lineup-row {
			grid-template-columns: 6.4rem 14px minmax(0, 1fr);
			gap: 22px;
			padding: 22px 0;
		}
	}

	/* The wire the lights hang on, running the length of the list. */
	.lineup-row::before {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		left: calc(5.2rem + 14px + 6.5px);
		width: 1px;
		background: var(--tcz-edge);
	}

	@media (min-width: 640px) {
		.lineup-row::before {
			left: calc(6.4rem + 22px + 6.5px);
		}
	}

	.lineup-row:first-child::before {
		top: 50%;
	}

	.lineup-row:last-child::before {
		bottom: 50%;
	}

	.lineup-time {
		font-size: 0.92rem;
		color: var(--tcz-text-soft);
		white-space: nowrap;
	}

	.lineup-light {
		position: relative;
		justify-self: center;
		align-self: center;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		border: 1px solid var(--tcz-slate-bright);
		background: var(--tcz-sky);
	}

	.lineup-row--done .lineup-light {
		border-color: var(--tcz-led);
		background: var(--tcz-led);
	}

	.lineup-row--now .lineup-light {
		width: 13px;
		height: 13px;
		border-color: var(--tcz-sodium);
		background: var(--tcz-sodium);
	}

	.lineup-row--now .lineup-time,
	.lineup-row--now .lineup-title {
		color: var(--tcz-sodium);
	}

	.lineup-title {
		display: block;
		font-size: clamp(1.3rem, 4vw, 1.85rem);
		font-weight: 700;
		line-height: 1.15;
		letter-spacing: -0.015em;
		color: var(--tcz-text);
	}

	.lineup-detail {
		display: block;
		margin-top: 6px;
		font-size: 0.95rem;
		line-height: 1.5;
		color: var(--tcz-text-soft);
	}
</style>
