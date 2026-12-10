<!--
	The Host's tools for running the night: invite friends, the program (events, podiums, brackets), the party's
	dates, news, the Secret Santa schedule, The Tab, friend locations, and the clock. Practical, but set like the rest
	of the site: hairlines between the tools, no boxes. Host only.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { liveClock, liveParty, toasts, viewerSession } from '#lib/app/appState.svelte.ts';
	import {
		adminInviteService,
		displaySessionService,
		isUsingApi,
		participantService
	} from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import ChipGroup from '#lib/components/ChipGroup.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import AdminTool from '#lib/features/admin/AdminTool.svelte';
	import HostGate from '#lib/features/admin/HostGate.svelte';
	import PostAnnouncementTool from '#lib/features/admin/PostAnnouncementTool.svelte';
	import SecretSantaTool from '#lib/features/admin/SecretSantaTool.svelte';
	import { clockPresets } from '#lib/features/clock/clockPresets.ts';
	import AdminInvitesTool from '#lib/features/invites/AdminInvitesTool.svelte';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import { dateAndTime, dayAndDate, time, ZONE_LABEL } from '#lib/shared/time/partyTime.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const viewer = $derived(viewerSession.viewer);
	const party = $derived(liveParty.or(data.party));
	const scored = $derived(data.events.filter((event) => event.scoring !== 'None'));
	const clockOptions = clockPresets.map((option) => ({
		value: option.preset,
		label: option.label
	}));

	/**
	 * API only: this browser becomes the TV. The display session is fetched while you're still the Host, then
	 * Party Mode opens, and only then is your own sign-in swapped for it (so no private page sees you leave).
	 */
	async function openPartyModeHere() {
		if (!displaySessionService) {
			return;
		}
		try {
			const session = await displaySessionService.create();
			await goto('/party');
			viewerSession.handOverToPartyScreen(session);
		} catch (error) {
			toasts.show(problemMessageOf(error), 'warning');
		}
	}
</script>

<svelte:head>
	<title>Admin · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<PageHeader signpost="Host tools" title="Running the night">
		{#if isUsingApi}
			Everything here is saved for the whole party, except the party clock, which is just this
			screen's.
		{:else}
			Everything here changes the in-memory data only, and resets when you refresh.
		{/if}
	</PageHeader>

	<HostGate>
		<div class="admin-grid">
			<div class="admin-wide">
				<AdminInvitesTool
					invites={adminInviteService}
					participants={participantService}
					isDemo={!isUsingApi}
				/>
			</div>

			<AdminTool
				title="The program"
				help="Add, edit and remove the night's events. Record a game's podium or run a tournament's bracket from the event itself."
			>
				<p class="tool-fact">
					<span class="data">{data.events.length}</span> events,
					<span class="data">{scored.length}</span> for points
				</p>
				<a href="/admin/events" class="link-row">Open the program <Icon name="arrow-right" /></a>
			</AdminTool>

			<AdminTool
				title="Party dates"
				help="When the doors open and when it ends. The countdown, the city and every event move with it."
			>
				<p class="tool-fact">
					{dayAndDate(party.startsAt)}, <span class="data">{time(party.startsAt)}</span> to
					<span class="data">{time(party.endsAt)}</span>
					{ZONE_LABEL}
				</p>
				<a href="/admin/party" class="link-row">Move the party <Icon name="arrow-right" /></a>
			</AdminTool>

			<SecretSantaTool giftBudget={party.giftBudget} />

			<AdminTool
				title="Wishlists"
				help="Read what everyone's hoping for, without seeing whose list is whose."
			>
				<a href="/admin/wishlists" class="link-row">Read the wishlists <Icon name="arrow-right" /></a>
			</AdminTool>

			<AdminTool
				title="The Tab"
				help="The potluck's shared bill. Lock it while you collect, and mark who's paid (or been paid back)."
			>
				<a href="/tab" class="link-row"><Icon name="receipt" /> Open The Tab</a>
			</AdminTool>

			<AdminTool
				title="Info page"
				help="Write what your friends should know: dress code, what to bring, house rules, questions. Also the map link to the house."
			>
				<a href="/admin/info" class="link-row">Edit the info <Icon name="arrow-right" /></a>
			</AdminTool>

			{#if viewer}
				<PostAnnouncementTool authorSlug={viewer.slug} />
			{/if}

			<AdminTool
				title="Friend locations"
				help="Pin where each friend's light stands in the city, or mark who lives at the TCZ House. Visitors only see the neighbourhood."
			>
				<a href="/admin/locations" class="link-row">
					<Icon name="map-pin" /> Open the locations map
				</a>
			</AdminTool>

			<AdminTool
				title="Party clock"
				help="Pretend it's another moment of the night. Everyone's view follows it."
			>
				<p class="clock-now data">
					<span class="clock-now-label">Right now</span>
					{dateAndTime(liveClock.now)}
					{ZONE_LABEL}
				</p>
				<ChipGroup
					label="Pretend it's"
					options={clockOptions}
					bind:value={() => liveClock.preset, (preset) => liveClock.usePreset(preset)}
				/>
				{#if displaySessionService}
					<div class="tv-link">
						<Button variant="outlined" startIcon="tv" onclick={openPartyModeHere}>
							Open Party Mode on this screen
						</Button>
						<p class="tv-note">
							This browser becomes the TV for 24 hours and stops being you. Sign in with your tag
							and code to come back.
						</p>
					</div>
				{:else}
					<a href="/party" class="link-row tv-link"><Icon name="tv" /> Open Party Mode on the TV</a>
				{/if}
			</AdminTool>
		</div>
	</HostGate>
</div>

<style>
	/* Phones: one tool after another. Desktop: two columns, still divided by hairlines rather than boxes. */
	.admin-grid {
		display: grid;
		gap: clamp(48px, 7vw, 72px);
	}

	@media (min-width: 900px) {
		.admin-grid {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			column-gap: 64px;
			row-gap: 72px;
			align-items: start;
		}

		/* Invites needs the room: the form and the whole list side by side. */
		.admin-wide {
			grid-column: 1 / -1;
		}
	}

	.tool-fact {
		margin: 0;
		font-size: 1.1rem;
		font-weight: 700;
	}

	.clock-now {
		display: grid;
		gap: 2px;
		margin: 0;
		font-size: 1.15rem;
	}

	.clock-now-label {
		font-family: var(--tcz-font-body);
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.tv-link {
		width: fit-content;
		margin-top: 8px;
	}

	.tv-note {
		margin: 10px 0 0;
		max-width: 46ch;
		font-size: 0.92rem;
		line-height: 1.5;
		color: var(--tcz-text-soft);
	}
</style>
