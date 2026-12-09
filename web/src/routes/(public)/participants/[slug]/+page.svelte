<!--
	A friend's player card. Public, so it can be shared. The Secret Santa hint only shows to the signed-in friend
	who drew this person; nobody else's pairing is ever revealed here. Someone who's invited but not in yet has no
	card: the page shows their photo, dimmed behind a dashed ring, instead.
-->
<script lang="ts">
	import { liveClock, viewerSession } from '#lib/app/appState.svelte.ts';
	import { secretSantaService } from '#lib/app/services.ts';
	import Icon from '#lib/components/icons/Icon.svelte';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import PlayerCard from '#lib/components/PlayerCard.svelte';
	import YourGlow from '#lib/features/participants/YourGlow.svelte';
	import { cityLitFraction } from '#lib/features/city-lights/cityLitFraction.ts';
	import {
		playerCardDescription,
		playerCardTitle
	} from '#lib/features/participants/playerCardMeta.ts';
	import { dayAndDate } from '#lib/shared/time/partyTime.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let viewersMatchSlug: string | null = $state(null);

	const viewer = $derived(viewerSession.viewer);
	const isViewer = $derived(viewer?.slug === data.person.slug);
	// Your own card follows your live profile, so a new colour shows on the card at once.
	const shownPerson = $derived(isViewer && viewer ? viewer : data.person);
	const isViewersMatch = $derived(viewersMatchSlug === data.person.slug);
	const lit = $derived(cityLitFraction(liveClock.now, data.party));

	$effect(() => {
		const giverSlug = viewer?.slug;
		const refresh = async () => {
			viewersMatchSlug = giverSlug ? await secretSantaService.getReceiverSlug(giverSlug) : null;
		};
		refresh();
		return secretSantaService.onStateChanged(refresh);
	});
</script>

<PageMeta
	title={playerCardTitle(data.person, data.party)}
	description={playerCardDescription(data.person, data.party)}
	type="profile"
/>

<div class="tcz-page">
	<a href="/participants" class="link-row back-link"><Icon name="arrow-left" /> The guest list</a>

	{#if data.person.status === 'Invited'}
		<!-- No card until they join: just their dimmed photo and what happens next. -->
		<div class="not-in">
			<PersonAvatar person={data.person} size="clamp(96px, 28vw, 140px)" />
			<div>
				<h1 class="profile-heading" tabindex="-1">{data.person.tag} is invited.</h1>
				<p class="profile-bio">
					Not in yet. Their player card switches on when they enter their invite code.
				</p>
			</div>
		</div>
	{:else}
	<div class="profile">
		<PlayerCard
			person={shownPerson}
			score={data.score}
			party={data.party}
			venueName={data.venueName}
			{lit}
			{isViewer}
		/>

		<div class="profile-story">
			<h2 class="profile-heading">{data.person.tag} is officially in.</h2>
			<p class="profile-bio">
				{data.person.fullName}, one of the lights above Busay on
				{dayAndDate(data.party.startsAt)}.
			</p>

			{#if isViewer}
				<p class="profile-note">This is you. Screenshot it, post it, flex a little.</p>
				<a href="/secret-santa" class="link-row">Edit your wishlist <Icon name="arrow-right" /></a>
				{#if viewer}
					<div class="profile-glow"><YourGlow person={viewer} /></div>
				{/if}
			{:else if isViewersMatch}
				<a href="/secret-santa" class="profile-match">
					<span class="profile-match-light" aria-hidden="true"></span>
					<span class="profile-match-text">
						<strong>{data.person.tag} is your Secret Santa match.</strong> Keep it quiet.
						<span class="link-row">See their wishlist <Icon name="arrow-right" /></span>
					</span>
				</a>
			{/if}

			{#if data.score && viewer}
				<a href="/leaderboard" class="link-row profile-link">
					Full leaderboard <Icon name="arrow-right" />
				</a>
			{/if}
		</div>
	</div>
	{/if}
</div>

<style>
	.not-in {
		display: grid;
		gap: 28px;
		justify-items: start;
		max-width: 40rem;
	}

	@media (min-width: 700px) {
		.not-in {
			grid-template-columns: auto minmax(0, 1fr);
			align-items: center;
			gap: 40px;
		}
	}

	.not-in .profile-heading {
		color: var(--tcz-text-soft);
	}

	.back-link {
		margin-bottom: clamp(24px, 5vw, 40px);
	}

	/* Phones: the card, then the story. From 860px: the card on the left, the story beside it. */
	.profile {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 44px;
		justify-items: center;
	}

	@media (min-width: 860px) {
		.profile {
			grid-template-columns: minmax(0, 390px) minmax(0, 1fr);
			align-items: center;
			justify-items: start;
			gap: 80px;
		}
	}

	.profile-story {
		width: 100%;
		max-width: 34rem;
	}

	.profile-heading {
		margin: 0;
		font-size: clamp(2rem, 6.4vw, 3rem);
		font-weight: 800;
		line-height: 1;
		letter-spacing: -0.025em;
	}

	.profile-bio {
		margin: 16px 0 24px;
		font-size: clamp(1.1rem, 3vw, 1.3rem);
		line-height: 1.6;
		color: var(--tcz-text-soft);
	}

	.profile-note {
		margin: 0 0 10px;
		color: var(--tcz-text-soft);
	}

	/* Yours: a sodium light and a sodium hairline, nothing boxed. */
	.profile-match {
		display: flex;
		gap: 14px;
		padding: 16px 0;
		border-block: 1px solid var(--tcz-sodium);
		color: var(--tcz-text);
		text-decoration: none;
	}

	.profile-match-light {
		width: 9px;
		height: 9px;
		margin-top: 7px;
		flex: none;
		border-radius: 50%;
		background: var(--tcz-sodium);
	}

	.profile-match-text {
		display: grid;
		gap: 10px;
		justify-items: start;
	}

	.profile-glow {
		margin-top: 28px;
	}

	.profile-link {
		display: flex;
		width: fit-content;
		margin-top: 20px;
	}
</style>
