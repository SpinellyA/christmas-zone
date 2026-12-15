<!--
	The drawn page's main moment. Face down, the card sits on the left with the practical bits beside it. Once it's
	turned over, it slides to the right and their wishlist comes out from behind it, on its right; the practical bits
	move below. Phones stack it all: the card, then the wishlist.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { santaRevealMemory } from '#lib/app/appState.svelte.ts';
	import Button from '#lib/components/Button.svelte';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import MatchCard from './MatchCard.svelte';
	import type { WishlistItem } from './wishlistItem.ts';
	import WishlistView from './WishlistView.svelte';

	interface Props {
		match: Participant;
		wishlist: readonly WishlistItem[];
		/** The practical bits: the budget, the privacy line, the dates. */
		children: Snippet;
	}

	let { match, wishlist, children }: Props = $props();

	const isRevealed = $derived(santaRevealMemory.isRevealed);
</script>

<div class="stage" class:stage--open={isRevealed}>
	<div class="stage-card"><MatchCard {match} /></div>

	{#if isRevealed}
		<section class="stage-wishlist" aria-labelledby="their-wishlist">
			<h2 id="their-wishlist" class="wishlist-title">{match.tag}'s wishlist</h2>
			<WishlistView items={wishlist} emptyText="They didn't write one before the draw. Go with your gut." />
			<div class="stage-hide">
				<Button variant="text" startIcon="eye-off" onclick={() => (santaRevealMemory.isRevealed = false)}>
					Hide again
				</Button>
			</div>
		</section>
	{:else}
		<div>{@render children()}</div>
	{/if}
</div>

{#if isRevealed}
	<div class="stage-below">{@render children()}</div>
{/if}

<style>
	.stage {
		display: grid;
		gap: 40px;
		margin-top: clamp(28px, 5vw, 48px);
	}

	.stage-card {
		width: min(100%, 340px);
		margin-inline: auto;
	}

	.wishlist-title {
		margin: 0 0 24px;
		font-size: clamp(1.7rem, 4vw, 2.4rem);
		font-weight: 800;
		letter-spacing: -0.02em;
	}

	.stage-hide {
		margin-top: 20px;
	}

	.stage-below {
		margin-top: 40px;
	}

	@media (min-width: 900px) {
		.stage {
			--slide: 0px;
			grid-template-columns: 340px minmax(0, 1fr);
			gap: 64px;
			align-items: center;
			padding-left: var(--slide);
		}

		.stage--open {
			--slide: clamp(40px, 12%, 150px);
		}

		.stage-card {
			z-index: 1;
			margin: 0;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.stage {
			transition: padding-left 0.8s var(--tcz-ease) 0.6s;
		}

		.stage-wishlist {
			animation: wishlist-out 0.8s var(--tcz-ease) 0.8s both;
		}
	}

	@keyframes wishlist-out {
		from {
			opacity: 0;
			transform: translateX(-120px);
		}
	}
</style>
