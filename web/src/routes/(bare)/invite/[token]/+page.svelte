<!--
	/invite/{token}: a friend's personal invite. "Hello, [Tag]. You're invited to TheChristmasZone. Please enter your
	invite code to join:", then the important stuff about the night. The right code makes them officially in: their
	light switches on, and they go into the site. Wrong codes, lockouts and dead links are explained in place.
	On the mock data any six digits work.
-->
<script lang="ts">
	import { liveClock, liveParty, viewerSession } from '#lib/app/appState.svelte.ts';
	import { areDemoToolsEnabled } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import { cityLitFraction } from '#lib/features/city-lights/cityLitFraction.ts';
	import FriendMarker from '#lib/features/city-lights/FriendMarker.svelte';
	import { placeFriendLights } from '#lib/features/city-lights/friendLights.ts';
	import CodeBoxes from '#lib/features/join/CodeBoxes.svelte';
	import { isCodeComplete } from '#lib/features/join/codeDigits.ts';
	import InviteDetails from '#lib/features/join/InviteDetails.svelte';
	import JoinFrame from '#lib/features/join/JoinFrame.svelte';
	import OfficiallyIn from '#lib/features/join/OfficiallyIn.svelte';
	import { signInProblem } from '#lib/features/join/signInProblem.ts';
	import { FALLBACK_GLOW_COLOR } from '#lib/features/participants/glowColor.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let code = $state('');
	let problem: string | null = $state(null);
	let isChecking = $state(false);
	/** Set once the code is right: who just switched on. */
	let joinedAs = $state<Participant | null>(null);
	const problemId = $props.id();

	const invitation = $derived(data.lookup.kind === 'found' ? data.lookup.invitation : null);
	const wasAlreadyIn = $derived(invitation?.status === 'Joined');
	/**
	 * The person as the greeting shows them (the invite page knows no slug, so the light is seeded by tag).
	 * Before they join, their light is off: it switches on with the right code.
	 */
	const greeted: Participant | null = $derived(
		invitation
			? {
					slug: `invite:${invitation.tag}`,
					tag: invitation.tag,
					fullName: invitation.tag,
					photoUrl: invitation.photoUrl,
					status: invitation.status,
					joinedAt: null,
					// The invite page doesn't hear their colour; the neutral ring until they're in.
					color: FALLBACK_GLOW_COLOR,
					livesAtHouse: false,
					location: null
				}
			: null
	);
	const baseLit = $derived(cityLitFraction(liveClock.now, liveParty.or(data.party)));
	// Joining switches on a bit more of the city.
	const lit = $derived(joinedAs ? Math.min(1, baseLit + 0.15) : baseLit);
	const yourLight = $derived(
		joinedAs ? placeFriendLights([{ slug: joinedAs.slug, label: joinedAs.tag }], 'invite')[0] : null
	);

	// Typing again clears the last problem, so it never describes an old attempt.
	$effect(() => {
		void code;
		problem = null;
	});

	async function join(event: SubmitEvent) {
		event.preventDefault();
		if (!isCodeComplete(code) || isChecking) {
			return;
		}
		isChecking = true;
		try {
			const result = await viewerSession.join(data.token, code);
			if (result.outcome === 'signed-in') {
				joinedAs = result.viewer;
				return;
			}
			problem = signInProblem(result, 'invite');
		} catch {
			problem = "Couldn't reach the party server. Check your connection and try again.";
		} finally {
			isChecking = false;
		}
	}
</script>

<svelte:head>
	<title>You're invited · TheChristmasZone</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#snippet cityMarkers()}
	{#if yourLight}
		<FriendMarker light={yourLight} href="/" isHighlighted isYours />
	{/if}
{/snippet}

<JoinFrame {lit} wide {cityMarkers}>
	<div class="invite">
		<div class="invite-main">
			{#if joinedAs}
				<OfficiallyIn person={joinedAs} party={data.party} {wasAlreadyIn} />
			{:else if invitation && greeted}
				<form class="join-card" onsubmit={join} novalidate>
					<PersonAvatar person={greeted} size="clamp(72px, 20vw, 96px)" />
					<h1 class="join-title" tabindex="-1">Hello, {invitation.tag}</h1>
					{#if wasAlreadyIn}
						<p class="invite-lede">You're already in TheChristmasZone.</p>
						<p class="invite-ask">Enter your invite code to sign back in on this device:</p>
					{:else}
						<p class="invite-lede">You're invited to TheChristmasZone.</p>
						<p class="invite-ask">Please enter your invite code to join:</p>
					{/if}
					<CodeBoxes
						bind:value={code}
						label="Invite code"
						invalid={problem !== null}
						describedBy={problem ? problemId : undefined}
						disabled={isChecking}
						autofocus
					/>
					{#if problem}
						<FormProblem id={problemId} message={problem} />
					{/if}
					<Button
						type="submit"
						size="large"
						endIcon="arrow-right"
						disabled={!isCodeComplete(code) || isChecking}
					>
						{#if isChecking}Checking…{:else if wasAlreadyIn}Sign in{:else}I'm in{/if}
					</Button>
					<p class="faint join-small">
						{#if areDemoToolsEnabled}
							Demo: any six digits work.
						{:else}
							The code is in the Host's message, with this link. Lost it? Ask the Host.
						{/if}
					</p>
				</form>
			{:else if data.lookup.kind === 'unknown'}
				<div class="join-card">
					<h1 class="join-title" tabindex="-1">This invite link doesn't work.</h1>
					<p class="muted">
						Check that you opened the whole link from the Host's message. The Host may also have
						sent a fresh one, which replaces this.
					</p>
					<p class="muted">Already in? <a href="/join">Sign in with your tag and code</a>.</p>
				</div>
			{:else if data.lookup.kind === 'problem'}
				<div class="join-card">
					<h1 class="join-title" tabindex="-1">Hold on a second.</h1>
					<FormProblem message={data.lookup.message} />
				</div>
			{/if}
		</div>

		<div class="invite-details">
			<InviteDetails
				party={data.party}
				venue={data.venue}
				dressCode={data.dressCode}
				now={liveClock.now}
			/>
		</div>
	</div>
</JoinFrame>

<style>
	/* Phones: the greeting and code, then the night. From 900px: side by side, the night set off by a hairline. */
	.invite {
		display: grid;
		gap: 56px;
	}

	@media (min-width: 900px) {
		.invite {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 72px;
			align-items: start;
		}

		.invite-details {
			padding: clamp(24px, 6vw, 48px) 0 0 56px;
			border-left: 1px solid var(--tcz-edge);
		}
	}

	.invite-lede {
		font-size: clamp(1.25rem, 3.8vw, 1.6rem);
		font-weight: 700;
		line-height: 1.2;
		text-wrap: balance;
	}

	.invite-ask {
		color: var(--tcz-text-soft);
	}
</style>
