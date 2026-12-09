<!--
	Admin → Events → one event (Host only). Edit its details; then, by its scoring: record the podium (Podium), or run
	the bracket (Tournament). The bracket and podium update live as they're played.
-->
<script lang="ts">
	import { liveParty, toasts } from '#lib/app/appState.svelte.ts';
	import { eventService } from '#lib/app/services.ts';
	import Icon from '#lib/components/icons/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import BracketManager from '#lib/features/admin-events/BracketManager.svelte';
	import EventEditorForm from '#lib/features/admin-events/EventEditorForm.svelte';
	import PodiumRecorder from '#lib/features/admin-events/PodiumRecorder.svelte';
	import HostGate from '#lib/features/admin/HostGate.svelte';
	import { draftOfEvent } from '#lib/features/events/eventDraft.ts';
	import type { EventRequest } from '#lib/features/events/eventRequest.ts';
	import { eventTypeInfo } from '#lib/features/events/eventType.ts';
	import type { PartyEvent } from '#lib/features/events/partyEvent.ts';
	import { peopleBySlug } from '#lib/features/participants/peopleBySlug.ts';
	import { time } from '#lib/shared/time/partyTime.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let fresh = $state<{ event: PartyEvent | null } | null>(null);
	/** Bumped after a save, so the form starts again from what the server kept. */
	let formVersion = $state(0);

	const event = $derived(fresh ? fresh.event : data.event);
	const party = $derived(liveParty.or(data.party));
	const people = $derived(peopleBySlug(data.people));

	$effect(() => {
		const slug = data.slug;
		const refresh = async () => {
			try {
				fresh = { event: await eventService.getEvent(slug) };
			} catch {
				// Keep what's showing.
			}
		};
		return eventService.onChanged(refresh);
	});

	async function save(request: EventRequest) {
		if (!event) {
			return;
		}
		const saved = await eventService.update(event.slug, request);
		fresh = { event: saved };
		formVersion++;
		toasts.show(`Saved ${saved.title}.`, 'success');
	}
</script>

<svelte:head>
	<title>{event?.title ?? 'Event'} · Admin · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<a href="/admin/events" class="link-row back-link"><Icon name="arrow-left" /> The program</a>

	{#if !event}
		<PageHeader title="That event is gone">
			It may have been removed. The program has everything that's on.
		</PageHeader>
	{:else}
		<PageHeader
			title={event.title}
			signpost="{eventTypeInfo(event.type).label}, {time(event.startsAt)} to {time(event.endsAt)}"
		>
			<a href="/program/{event.slug}" class="link-row">See it as the guests do <Icon name="arrow-right" /></a>
		</PageHeader>

		<HostGate>
			{#if event.scoring === 'Tournament'}
				<section class="chapter-tight" aria-labelledby="bracket-title">
					<h2 id="bracket-title" class="tool-title">The bracket</h2>
					{#key event.bracket?.entrantSlugs.join(',') ?? 'none'}
						<BracketManager {event} people={data.people} peopleBySlug={people} />
					{/key}
				</section>
			{:else if event.scoring === 'Podium'}
				<section class="chapter-tight" aria-labelledby="podium-title">
					<h2 id="podium-title" class="tool-title">The podium</h2>
					<p class="tool-help">1st, 2nd and 3rd earn 5, 3 and 1 points{event.format === 'Teams' ? ' for every team member' : event.format === 'Pairs' ? ' for each partner' : ''}.</p>
					{#key `${event.results?.recordedAt ?? 'none'}-${formVersion}`}
						<PodiumRecorder {event} people={data.people} />
					{/key}
				</section>
			{/if}

			<section class="chapter-tight" aria-labelledby="details-title">
				<h2 id="details-title" class="tool-title">Details</h2>
				{#key `${event.slug}-${formVersion}`}
					<EventEditorForm
						initial={draftOfEvent(event)}
						partyStartsAt={party.startsAt}
						partyEndsAt={party.endsAt}
						people={data.people}
						submitLabel="Save changes"
						onSubmit={save}
						cancelHref="/admin/events"
					/>
				{/key}
			</section>
		</HostGate>
	{/if}
</div>

<style>
	.back-link {
		margin-bottom: clamp(24px, 5vw, 40px);
	}

	.chapter-tight + .chapter-tight {
		margin-top: clamp(56px, 9vw, 96px);
	}

	.tool-title {
		margin: 0 0 16px;
		font-size: clamp(1.5rem, 4.6vw, 1.9rem);
		font-weight: 800;
		line-height: 1.05;
		letter-spacing: -0.02em;
	}

	.tool-help {
		margin: -6px 0 16px;
		max-width: 52ch;
		color: var(--tcz-text-soft);
	}
</style>
