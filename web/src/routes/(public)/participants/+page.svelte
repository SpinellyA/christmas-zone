<!--
	The guest list: everyone who's officially in, shown normally, then a separate, dimmed "Invited" section for the
	people who haven't entered their code yet. Prerendered from whatever the build saw; in the browser it reads the
	list again (API mode) and follows changes, so new joiners appear without a reload.
-->
<script lang="ts">
	import { viewerSession } from '#lib/app/appState.svelte.ts';
	import { isUsingApi, participantService } from '#lib/app/services.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import { followGuestList } from '#lib/features/participants/followGuestList.ts';
	import GuestListRow from '#lib/features/participants/GuestListRow.svelte';
	import { splitGuestList } from '#lib/features/participants/guestListSplit.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let freshPeople: readonly Participant[] | null = $state(null);
	const guests = $derived(splitGuestList(freshPeople ?? data.people));

	$effect(() =>
		followGuestList(participantService, (people) => (freshPeople = people), {
			refreshNow: isUsingApi
		})
	);
</script>

<PageMeta
	title="The guest list · {data.party.name}"
	description="One house in Busay, one very long night. Meet everyone who's officially in."
/>

<div class="tcz-page">
	<PageHeader title="The guest list">
		One house in Busay, one very long night. Everyone who's officially in. Tap a name to see their
		player card.
	</PageHeader>

	<p class="guest-count">
		<span class="guest-count-light" aria-hidden="true"></span>
		<span><span class="data">{guests.joined.length}</span> officially in</span>
		{#if guests.invited.length > 0}
			<span class="guest-count-off" aria-hidden="true"></span>
			<span><span class="data">{guests.invited.length}</span> invited</span>
		{/if}
	</p>

	{#if guests.joined.length > 0}
		<ul class="hairline-list guest-list">
			{#each guests.joined as person (person.slug)}
				<li>
					<GuestListRow {person} isViewer={person.slug === viewerSession.viewer?.slug} />
				</li>
			{/each}
		</ul>
	{:else}
		<p class="empty-line">Nobody's in yet. The first light switches on soon.</p>
	{/if}

	{#if guests.invited.length > 0}
		<section class="invited" aria-labelledby="invited-title">
			<h2 id="invited-title" class="invited-title">Invited</h2>
			<p class="invited-lede">
				On the list, not in yet. Their lights switch on when they enter their invite code.
			</p>
			<ul class="hairline-list guest-list">
				{#each guests.invited as person (person.slug)}
					<li><GuestListRow {person} isViewer={false} /></li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

<style>
	.guest-count {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 10px;
		margin: 0 0 8px;
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--tcz-text-soft);
	}

	.guest-count-light,
	.guest-count-off {
		width: 7px;
		height: 7px;
		border-radius: 50%;
	}

	.guest-count-light {
		background: var(--tcz-city);
	}

	/* An invited light: a dashed ring, not lit. */
	.guest-count-off {
		margin-left: 10px;
		border: 1px dashed var(--tcz-slate-bright);
	}

	.guest-list {
		margin-top: 8px;
	}

	.invited {
		margin-top: clamp(56px, 9vw, 88px);
	}

	.invited-title {
		margin: 0;
		font-size: clamp(1.6rem, 5vw, 2.2rem);
		font-weight: 800;
		line-height: 1;
		letter-spacing: -0.02em;
		color: var(--tcz-text-soft);
	}

	.invited-lede {
		margin: 10px 0 4px;
		max-width: 46ch;
		line-height: 1.5;
		color: var(--tcz-text-faint);
		text-wrap: balance;
	}

	/* Two columns on wide screens, with a hairline above every row
	   (the shared .hairline-list only draws between rows, which breaks across columns). */
	@media (min-width: 1100px) {
		.guest-list {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: 64px;
			border-bottom: 1px solid var(--tcz-edge);
		}

		.guest-list > li {
			border-top: 1px solid var(--tcz-edge);
		}
	}
</style>
