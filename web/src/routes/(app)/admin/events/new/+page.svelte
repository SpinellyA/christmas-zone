<!-- Admin → Events → Add (Host only): the event form, starting as a game at the party's start. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { liveParty, toasts } from '#lib/app/appState.svelte.ts';
	import { eventService } from '#lib/app/services.ts';
	import Icon from '#lib/components/icons/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import EventEditorForm from '#lib/features/admin-events/EventEditorForm.svelte';
	import HostGate from '#lib/features/admin/HostGate.svelte';
	import { emptyEventDraft } from '#lib/features/events/eventDraft.ts';
	import type { EventRequest } from '#lib/features/events/eventRequest.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const party = $derived(liveParty.or(data.party));

	async function create(request: EventRequest) {
		const saved = await eventService.create(request);
		toasts.show(`${saved.title} is on the program.`, 'success');
		// Tournaments and podium games carry on on their own page: players, bracket, results.
		await goto(saved.scoring === 'None' ? '/admin/events' : `/admin/events/${saved.slug}`);
	}
</script>

<svelte:head>
	<title>Add an event · Admin · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<a href="/admin/events" class="link-row back-link"><Icon name="arrow-left" /> The program</a>
	<PageHeader title="Add an event">
		Pick what kind it is first: the form only asks for what that kind needs.
	</PageHeader>

	<HostGate>
		<EventEditorForm
			initial={emptyEventDraft(party.startsAt)}
			partyStartsAt={party.startsAt}
			partyEndsAt={party.endsAt}
			people={data.people}
			submitLabel="Add to the program"
			onSubmit={create}
			cancelHref="/admin/events"
		/>
	</HostGate>
</div>

<style>
	.back-link {
		margin-bottom: clamp(24px, 5vw, 40px);
	}
</style>
