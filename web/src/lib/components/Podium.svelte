<!--
	The podium, shared by the Leaderboard's top three and each game's results: three buildings on the skyline.
	Each step is a hairline building with its windows lit in its medal's light: sodium for 1st (the winner),
	LED white for 2nd, dim blue for 3rd. The rank sits on the roof in measured figures.
	Height follows the slot (2nd, 1st, 3rd from the left); the light follows the rank, so ties share a medal.
-->
<script lang="ts">
	import type { PodiumStep } from '#lib/features/leaderboard/podium.ts';
	import PersonAvatar from './PersonAvatar.svelte';

	interface Props {
		steps: readonly PodiumStep[];
		label: string;
	}

	let { steps, label }: Props = $props();

	// Each podium on a page needs its own window pattern ids.
	const id = $props.id();

	function avatarSize(step: PodiumStep): string {
		if (step.people.length > 1) {
			return 'clamp(26px, 7vw, 34px)';
		}
		return step.slot === 'top' ? 'clamp(64px, 18vw, 88px)' : 'clamp(48px, 13vw, 64px)';
	}
</script>

{#snippet who(step: PodiumStep)}
	<span class="podium-avatars">
		{#each step.people as person (person.slug)}
			<PersonAvatar {person} size={avatarSize(step)} />
		{/each}
	</span>
	<span class="podium-name" class:is-yours={step.isYours}>{step.name}</span>
	{#if step.isYours}
		<span class="podium-you">{step.people.length > 1 ? "That's your team" : "That's you"}</span>
	{/if}
	<span class="podium-points data">{step.pointsLabel}</span>
{/snippet}

<ol class="podium" aria-label={label}>
	{#each steps as step (step.key)}
		<li class="podium-step podium-step--{step.slot} podium-step--{step.medal}">
			{#if step.href}
				<a href={step.href} class="podium-who">{@render who(step)}</a>
			{:else}
				<span class="podium-who">{@render who(step)}</span>
			{/if}
			<span class="podium-building">
				<span class="podium-rank data" aria-label="Place {step.rank}">{step.rank}</span>
				<svg class="podium-windows" aria-hidden="true" focusable="false">
					<defs>
						<!-- A block of four windows; one of them is dark, so the building looks lived in. -->
						<pattern id="{id}-{step.key}" width="26" height="26" patternUnits="userSpaceOnUse">
							<circle class="window" cx="6.5" cy="6.5" r="1.7" />
							<circle class="window" cx="19.5" cy="6.5" r="1.7" />
							<circle class="window window--off" cx="6.5" cy="19.5" r="1.7" />
							<circle class="window" cx="19.5" cy="19.5" r="1.7" />
						</pattern>
					</defs>
					<rect width="100%" height="100%" fill="url(#{id}-{step.key})" />
				</svg>
			</span>
		</li>
	{/each}
</ol>

<style>
	.podium {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		align-items: end;
		gap: 10px;
		max-width: 640px;
		margin: 0 auto;
		padding: 0;
		/* The ground the three buildings stand on. */
		border-bottom: 1px solid var(--tcz-slate-bright);
		list-style: none;
	}

	@media (min-width: 640px) {
		.podium {
			gap: 18px;
		}
	}

	.podium-step {
		--lamp: var(--tcz-led);
		--wall: var(--tcz-slate-bright);
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 0;
		text-align: center;
	}

	.podium-step--gold {
		--lamp: var(--tcz-sodium);
		--wall: var(--tcz-sodium);
	}

	.podium-step--bronze {
		--lamp: var(--tcz-dim-blue);
	}

	.podium-who {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		max-width: 100%;
		color: inherit;
		text-decoration: none;
	}

	a.podium-who:hover .podium-name,
	a.podium-who:focus-visible .podium-name {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
	}

	.podium-avatars {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 2px;
		margin-bottom: 6px;
	}

	.podium-name {
		max-width: 100%;
		font-size: clamp(1.05rem, 3.8vw, 1.5rem);
		font-weight: 800;
		line-height: 1.1;
		letter-spacing: -0.015em;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}

	.podium-step--top .podium-name {
		font-size: clamp(1.4rem, 6vw, 2.3rem);
		letter-spacing: -0.025em;
	}

	.podium-you {
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--tcz-sodium);
	}

	.podium-points {
		font-size: 0.85rem;
		color: var(--tcz-text-soft);
	}

	/* The building: a hairline outline open at the bottom, standing on the ground line. */
	.podium-building {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		margin-top: 12px;
		padding: 10px 10px 0;
		border: 1px solid var(--wall);
		border-bottom: 0;
		border-radius: var(--tcz-radius-small) var(--tcz-radius-small) 0 0;
	}

	.podium-rank {
		font-size: clamp(1.8rem, 7vw, 2.8rem);
		font-weight: 500;
		line-height: 1;
		color: var(--lamp);
	}

	.podium-windows {
		flex: 1;
		width: 100%;
		margin-top: 8px;
	}

	.window {
		fill: var(--lamp);
	}

	.window--off {
		fill: var(--tcz-light-off);
	}

	.podium-step--top .podium-building {
		height: clamp(140px, 32vw, 200px);
	}

	.podium-step--second .podium-building {
		height: clamp(100px, 22vw, 140px);
	}

	.podium-step--third .podium-building {
		height: clamp(76px, 16vw, 104px);
	}

	/* The buildings light up floor by floor when the podium arrives. */
	@media (prefers-reduced-motion: no-preference) {
		.podium-windows {
			animation: windows-on 1.2s steps(1, end) both;
		}

		.podium-step--second .podium-windows {
			animation-delay: 0.25s;
		}

		.podium-step--top .podium-windows {
			animation-delay: 0.5s;
		}
	}

	@keyframes windows-on {
		0% {
			opacity: 0;
		}
		30% {
			opacity: 1;
		}
		42% {
			opacity: 0.3;
		}
		56% {
			opacity: 1;
		}
	}
</style>
