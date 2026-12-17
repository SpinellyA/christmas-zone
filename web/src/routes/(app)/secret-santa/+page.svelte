<!--
	Your private Secret Santa page, in one of three states:
	- Not drawn: write your wishlist. When the names are drawn (and wishlists lock), counted down to the second.
	- Drawn: press the star to turn your match's card over, then their wishlist; yours is locked.
	- Revealed: the full string of who gave to whom.
	The draw happens by itself on its date (the server's schedule), and the page flips over live when it does.
-->
<script lang="ts">
	import { liveClock, liveParty, santaRevealMemory, toasts, viewerSession } from '#lib/app/appState.svelte.ts';
	import { areDemoToolsEnabled, santaSwapService, secretSantaService, wishlistService } from '#lib/app/services.ts';
	import ChipGroup from '#lib/components/ChipGroup.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import NightCountdown from '#lib/components/NightCountdown.svelte';
	import { countdownUntil } from '#lib/features/party/countdown.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import MatchStage from '#lib/features/secret-santa/MatchStage.svelte';
	import SantaKeyDates from '#lib/features/secret-santa/SantaKeyDates.svelte';
	import { drawLineFor, santaSignpostFor, santaTitleFor } from '#lib/features/secret-santa/santaPageText.ts';
	import SantaRing from '#lib/features/secret-santa/SantaRing.svelte';
	import SantaSealedCard from '#lib/features/secret-santa/SantaSealedCard.svelte';
	import SantaSwapAsk from '#lib/features/secret-santa/SantaSwapAsk.svelte';
	import SantaSwapNews from '#lib/features/secret-santa/SantaSwapNews.svelte';
	import { NO_SWAPS, type SantaSwaps } from '#lib/features/secret-santa/santaSwaps.ts';
	import type { SantaStatus } from '#lib/features/secret-santa/santaStatus.ts';
	import { giftLoops } from '#lib/features/secret-santa/secretSantaPairingRules.ts';
	import { secretSantaStates, type SecretSantaState } from '#lib/features/secret-santa/secretSantaState.ts';
	import WishlistEditor from '#lib/features/secret-santa/WishlistEditor.svelte';
	import type { WishlistItem } from '#lib/features/secret-santa/wishlistItem.ts';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import type { Instant } from '#lib/shared/time/partyTime.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let status = $state<SantaStatus | null>(null);
	let match: Participant | null = $state(null);
	let matchWishlist: readonly WishlistItem[] = $state([]);
	let swaps = $state.raw<SantaSwaps>(NO_SWAPS);
	let loops: string[][] = $state([]);

	const viewer = $derived(viewerSession.viewer);
	const party = $derived(liveParty.or(data.party));
	const drawState = $derived(status?.state ?? null);
	const toDraw = $derived(status ? countdownUntil(liveClock.now, status.drawAt) : null);
	const demoStates = secretSantaStates.map((option) => ({
		value: option.state,
		label: option.label
	}));

	const tagOf = (slug: string) => data.people.get(slug)?.tag ?? slug;

	async function refresh(viewerSlug: string | undefined) {
		const current = await secretSantaService.getStatus();
		const matchSlug = viewerSlug ? await secretSantaService.getReceiverSlug(viewerSlug) : null;
		swaps = viewerSlug ? await santaSwapService.getMine(viewerSlug) : NO_SWAPS;
		// A swap (or redraw) gave you someone new: the card goes face down again, so you get to turn it over.
		if (match && match.slug !== matchSlug) {
			santaRevealMemory.isRevealed = false;
		}
		match = matchSlug ? (data.people.get(matchSlug) ?? null) : null;
		matchWishlist = matchSlug ? await wishlistService.get(matchSlug) : [];
		// The full draw is only loaded once it's been revealed to everyone.
		loops = current.state === 'Revealed' ? giftLoops(await secretSantaService.getPairings()) : [];
		status = current;
	}

	$effect(() => {
		const viewerSlug = viewer?.slug;
		refresh(viewerSlug);
		return secretSantaService.onStateChanged(() => refresh(viewerSlug));
	});

	// The countdown reached the draw: ask once, the names may be drawn now (with the API, live news follows too).
	let checkedDrawAt: number | null = null;
	$effect(() => {
		if (status?.state === 'NotDrawn' && toDraw?.isFinished && checkedDrawAt !== status.drawAt) {
			checkedDrawAt = status.drawAt;
			void refresh(viewer?.slug);
		}
	});

	/** Mock data only: "Drawn" from "Not drawn" runs the draw, as the Host would. */
	async function demoSetState(next: SecretSantaState) {
		try {
			if (next === 'Drawn' && drawState === 'NotDrawn') {
				await secretSantaService.draw();
			} else {
				await secretSantaService.setState(next);
			}
		} catch (error) {
			toasts.show(problemMessageOf(error), 'warning');
		}
	}
</script>

<svelte:head>
	<title>Secret Santa · TheChristmasZone</title>
</svelte:head>

{#snippet practicalBits(drawAt: Instant)}
	{#if drawState !== 'NotDrawn'}
		<p class="santa-lede">
			Budget: {party.giftBudget}. One gift each, wrapped, with a name tag only.
		</p>
	{/if}
	<!-- Once everything is revealed there's nothing secret left, so the privacy line goes away. -->
	{#if drawState !== 'Revealed'}
		<p class="santa-privacy">
			<Icon name="lock" size={16} /> Only you can see this page. Keep it out of the group chat.
		</p>
	{/if}
	<SantaKeyDates {party} {drawAt} now={liveClock.now} />
{/snippet}

{#if viewer && status && drawState}
	<div class="tcz-page">
		<!-- The hero: your match is the moment. Phones stack the words above the card; desktop sets them side by side. -->
		<section
			class="santa-hero"
			class:santa-hero--single={drawState !== 'NotDrawn'}
			aria-labelledby="santa-title"
		>
			<div>
				<h1 id="santa-title" class="santa-title" tabindex="-1">{santaTitleFor(drawState)}</h1>
				<p class="santa-signpost">{santaSignpostFor(drawState, viewer.tag)}</p>
				{#if drawState === 'NotDrawn'}
					<p class="santa-lede">{drawLineFor(status, liveClock.now)}</p>
					{#if toDraw && !toDraw.isFinished && !status.drawBlockedReason}
						<div class="santa-countdown">
							<p class="santa-countdown-label">Names drawn in</p>
							<NightCountdown value={toDraw} />
						</div>
					{/if}
					{@render practicalBits(status.drawAt)}
				{:else if drawState === 'Drawn' && match}
					<SantaSwapNews {swaps} viewerSlug={viewer.slug} {tagOf} />
					<!-- Keyed, so a new match gets a fresh, face-down card. -->
					{#key match.slug}
						<MatchStage {match} wishlist={matchWishlist}>
							{@render practicalBits(status.drawAt)}
						</MatchStage>
					{/key}
				{:else}
					{#if drawState === 'Drawn'}
						<p class="santa-lede">You're not in this draw. Ask the Host if that's a surprise.</p>
					{/if}
					{@render practicalBits(status.drawAt)}
				{/if}
			</div>

			{#if drawState === 'NotDrawn'}
				<SantaSealedCard drawOn={status.drawAt} />
			{/if}
		</section>

		{#if drawState === 'NotDrawn'}
			<section class="chapter chapter--split" aria-labelledby="your-wishlist">
				<h2 id="your-wishlist" class="chapter-title">Your wishlist</h2>
				<div>
					<WishlistEditor participantSlug={viewer.slug} isLocked={status.wishlistsLocked} />
				</div>
			</section>

		{:else if drawState === 'Revealed'}
			<section class="chapter" aria-labelledby="who-gave">
				<h2 id="who-gave" class="chapter-title">Who gave to whom</h2>
				<SantaRing {loops} people={data.people} viewerSlug={viewer.slug} />
			</section>

			<section class="chapter chapter--split" aria-labelledby="thanks">
				<h2 id="thanks" class="chapter-title">Thank-you notes</h2>
				<p class="empty-line">Thank-you notes land here after the party.</p>
			</section>
		{/if}

		{#if drawState === 'Drawn'}
			<section class="chapter chapter--split" aria-labelledby="your-wishlist">
				<h2 id="your-wishlist" class="chapter-title">Your wishlist</h2>
				<div>
					<WishlistEditor participantSlug={viewer.slug} isLocked={status.wishlistsLocked} />
				</div>
			</section>
		{/if}

		{#if swaps.canAsk.length > 0}
			<section class="chapter chapter--split" aria-labelledby="swap-matches">
				<h2 id="swap-matches" class="chapter-title">Swap matches</h2>
				<SantaSwapAsk {swaps} viewerSlug={viewer.slug} {tagOf} />
			</section>
		{/if}

		{#if drawState !== 'Revealed'}
			<section class="chapter chapter--split" aria-labelledby="santa-rules">
				<h2 id="santa-rules" class="chapter-title">The rules</h2>
				<ul class="hairline-list santa-rules">
					<li>The budget is {party.giftBudget}. Thoughtful beats expensive.</li>
					{#each party.secretSantaRules as rule (rule)}
						<li>{rule}</li>
					{/each}
				</ul>
			</section>
		{/if}

		<!-- Mock data only: with the API, only the Host moves the draw along (from Admin). -->
		{#if areDemoToolsEnabled}
			<section class="demo-strip" aria-label="Demo controls">
				<span>Demo: Secret Santa state</span>
				<ChipGroup label="Secret Santa state" options={demoStates} bind:value={() => drawState, demoSetState} />
			</section>
		{/if}
	</div>
{/if}

<style>
	/* The hero: words on the left, your card on the right (desktop). Phones stack them. */
	.santa-hero {
		display: grid;
		gap: 40px;
	}

	@media (min-width: 900px) {
		.santa-hero {
			grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
			gap: 64px;
			align-items: center;
		}

		.santa-hero--single {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	.santa-title {
		margin: 0;
		font-size: clamp(2.6rem, 9vw, 4.8rem);
		font-weight: 800;
		line-height: 0.95;
		letter-spacing: -0.03em;
	}

	/* The same hairline-leader line every inner page has under its title. */
	.santa-signpost {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 16px 0 0;
		font-size: 0.85rem;
		color: var(--tcz-text-soft);
	}

	.santa-signpost::before {
		content: '';
		width: 24px;
		height: 1px;
		flex: none;
		background: var(--tcz-slate-bright);
	}

	.santa-lede {
		margin: 18px 0 0;
		max-width: 42ch;
		font-size: clamp(1.05rem, 3vw, 1.25rem);
		line-height: 1.55;
		color: var(--tcz-text-soft);
		text-wrap: balance;
	}

	.santa-countdown {
		display: grid;
		justify-items: start;
		gap: 8px;
		margin-top: 24px;
	}

	.santa-countdown-label {
		margin: 0;
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--tcz-text-soft);
	}

	.santa-privacy {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 22px 0 0;
		font-size: 0.92rem;
		color: var(--tcz-text-soft);
	}

	/* The rules read as plain, roomy lines. */
	.santa-rules li {
		padding: 16px 0;
		font-size: clamp(1.1rem, 3.2vw, 1.3rem);
		font-weight: 600;
		line-height: 1.4;
		color: var(--tcz-text);
		text-wrap: pretty;
	}

	.santa-rules li:first-child {
		padding-top: 0;
	}
</style>
