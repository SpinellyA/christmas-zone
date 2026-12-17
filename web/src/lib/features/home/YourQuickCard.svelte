<!--
	The one line on Home that's just for you: your Secret Santa nudge. Not a box: a row between two hairlines.
	Its light is sodium only while there's something for you to do (before the party);
	during and after the party it steps back to plain white. Signed-out visitors don't see it.
-->
<script lang="ts">
	import { liveClock, viewerSession } from '#lib/app/appState.svelte.ts';
	import { santaSwapService, secretSantaService, wishlistService } from '#lib/app/services.ts';
	import Icon from '#lib/components/icons/Icon.svelte';
	import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
	import { partyPhaseAt } from '#lib/features/party/partyPhase.ts';
	import type { SecretSantaState } from '#lib/features/secret-santa/secretSantaState.ts';
	import { santaNudgeFor } from './santaNudges.ts';

	interface Props {
		party: PartyDetails;
	}

	let { party }: Props = $props();

	let santaState: SecretSantaState | null = $state(null);
	let hasEmptyWishlist = $state(false);
	let hasSwapRequest = $state(false);

	const viewer = $derived(viewerSession.viewer);
	const nudge = $derived(
		santaState === null
			? null
			: santaNudgeFor(partyPhaseAt(liveClock.now, party), santaState, hasEmptyWishlist, party, hasSwapRequest)
	);

	$effect(() => {
		const slug = viewer?.slug;
		// Visitors (and the TV) aren't anyone, so there's no nudge and nothing to ask the API for.
		if (!slug) {
			santaState = null;
			return;
		}
		const refresh = async () => {
			santaState = await secretSantaService.getState();
			hasSwapRequest = (await santaSwapService.getMine(slug)).incoming.length > 0;
			hasEmptyWishlist = (await wishlistService.get(slug)).length === 0;
		};
		refresh();
		return secretSantaService.onStateChanged(refresh);
	});
</script>

{#if viewer && nudge}
	<div class="landing-wrap quick-wrap">
		<a href="/secret-santa" class="quick-card" class:quick-card--quiet={!nudge.isHighlighted}>
			<span class="quick-card-icon"><Icon name="gift" size={22} /></span>
			<span class="quick-card-text">
				<span class="quick-card-title">Hi {viewer.tag}. {nudge.headline}</span>
				<span class="quick-card-body">{nudge.body}</span>
			</span>
			<span class="quick-card-arrow"><Icon name="chevron-right" size={20} /></span>
		</a>
	</div>
{/if}

<style>
	.quick-wrap {
		padding-top: clamp(32px, 5vw, 56px);
	}

	.quick-card {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 18px 2px;
		border-block: 1px solid var(--tcz-edge);
		color: inherit;
		text-decoration: none;
		transition: border-color 0.25s var(--tcz-ease);
	}

	.quick-card:hover,
	.quick-card:focus-visible {
		border-color: var(--tcz-slate-bright);
	}

	.quick-card-icon {
		display: inline-flex;
		flex: none;
		color: var(--tcz-sodium);
	}

	.quick-card--quiet .quick-card-icon {
		color: var(--tcz-text);
	}

	.quick-card-text {
		flex: 1;
		min-width: 0;
	}

	.quick-card-title {
		display: block;
		font-size: 1.2rem;
		font-weight: 700;
		line-height: 1.2;
	}

	.quick-card-body {
		display: block;
		margin-top: 3px;
		font-size: 0.95rem;
		color: var(--tcz-text-soft);
	}

	.quick-card-arrow {
		display: inline-flex;
		color: var(--tcz-text-soft);
		transition: transform 0.3s var(--tcz-ease);
	}

	.quick-card:hover .quick-card-arrow {
		transform: translateX(3px);
	}
</style>
