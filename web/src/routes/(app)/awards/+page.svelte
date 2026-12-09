<!--
	The superlatives: a string of dark lights until the ceremony (by the party clock), then one row each,
	with the winner's light switched on beside their name.
-->
<script lang="ts">
	import { liveClock, viewerSession } from '#lib/app/appState.svelte.ts';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import AwardsSealedLine from '#lib/features/awards/AwardsSealedLine.svelte';
	import { areAwardsUnsealed, areWinnersKnown } from '#lib/features/awards/awardsSeal.ts';
	import { time } from '#lib/shared/time/partyTime.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// With the API the server decides: until it sends the winners, the awards stay sealed here too.
	const isUnsealed = $derived(
		areAwardsUnsealed(liveClock.now, data.party) && areWinnersKnown(data.awards)
	);
	const viewerSlug = $derived(viewerSession.viewer?.slug ?? null);
</script>

<svelte:head>
	<title>Awards · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<PageHeader signpost="Superlatives" title="Awards">
		Decided on the night, unsealed at <span class="data">{time(data.party.awardsRevealAt)}</span>.
	</PageHeader>

	{#if !isUnsealed}
		<AwardsSealedLine count={data.awards.length} revealAt={data.party.awardsRevealAt} />

		<section class="chapter chapter--split" aria-labelledby="award-names">
			<h2 id="award-names" class="chapter-title">Up for grabs</h2>
			<ul class="hairline-list award-names">
				{#each data.awards as award (award.name)}
					<li>
						<span class="award-off" aria-hidden="true"></span>
						<span class="row-title">{award.name}</span>
					</li>
				{/each}
			</ul>
		</section>
	{:else}
		<ul class="hairline-list">
			{#each data.awards as award (award.name)}
				{@const winner = award.winnerSlug ? data.people.get(award.winnerSlug) : undefined}
				{#if winner}
					{@const isYou = winner.slug === viewerSlug}
					<li class="award">
						<PersonAvatar person={winner} size="64px" />
						<div>
							<h2 class="award-name">{award.name}</h2>
							<p class="award-winner" class:is-yours={isYou}>
								<a href="/participants/{winner.slug}">{winner.tag}</a>
								{#if isYou}<span class="award-you">That's you</span>{/if}
							</p>
							<p class="award-reason">{award.description}</p>
						</div>
					</li>
				{/if}
			{/each}
		</ul>
	{/if}
</div>

<style>
	/* Each award still to come: a dark light beside its name. */
	.award-names li {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 14px 0;
	}

	.award-names li:first-child {
		padding-top: 0;
	}

	.award-names .row-title {
		color: var(--tcz-text-soft);
	}

	.award-off {
		width: 9px;
		height: 9px;
		flex: none;
		border-radius: 50%;
		background: var(--tcz-light-off);
	}

	/* Each award: the award's name small, the winner's name big underneath, the reason after. */
	.award {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr);
		gap: 20px;
		align-items: center;
		padding: clamp(24px, 4vw, 36px) 0;
	}

	.award:first-child {
		padding-top: 0;
	}

	.award-name {
		margin: 0;
		font-size: 1rem;
		font-weight: 700;
		letter-spacing: 0;
		color: var(--tcz-text-soft);
	}

	.award-winner {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 14px;
		margin: 4px 0 0;
		font-size: clamp(1.9rem, 6.4vw, 2.8rem);
		font-weight: 800;
		line-height: 1;
		letter-spacing: -0.03em;
	}

	.award-winner a {
		color: inherit;
		text-decoration: none;
	}

	.award-winner a:hover {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
	}

	.award-you {
		font-size: 0.9rem;
		font-weight: 700;
		letter-spacing: 0;
	}

	.award-reason {
		margin: 8px 0 0;
		max-width: 52ch;
		line-height: 1.5;
		color: var(--tcz-text-soft);
	}
</style>
