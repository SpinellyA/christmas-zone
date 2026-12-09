<!--
	Admin → Events (Host only): the night's program as a hairline list in running order. Add an event, open one to
	edit it (and record its podium or run its bracket), or remove it (asked first). The order is set by start times;
	the arrows only appear where two events start at the same minute.
-->
<script lang="ts">
	import { liveParty, toasts } from '#lib/app/appState.svelte.ts';
	import { eventService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import AdminEventRow from '#lib/features/admin-events/AdminEventRow.svelte';
	import HostGate from '#lib/features/admin/HostGate.svelte';
	import { hasSameMinuteEvents, reorderChoicesAt, slugsAfterMove } from '#lib/features/events/eventOrder.ts';
	import { followProgram } from '#lib/features/events/followProgram.ts';
	import type { PartyEvent } from '#lib/features/events/partyEvent.ts';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import { dayAndDate, time } from '#lib/shared/time/partyTime.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let freshEvents: readonly PartyEvent[] | null = $state(null);

	const events = $derived(freshEvents ?? data.events);
	const party = $derived(liveParty.or(data.party));

	$effect(() => followProgram(eventService, (fresh) => (freshEvents = fresh)));

	async function move(slug: string, direction: 'up' | 'down') {
		try {
			freshEvents = await eventService.reorder(slugsAfterMove(events, slug, direction));
		} catch (error) {
			toasts.show(problemMessageOf(error), 'warning');
		}
	}

	async function remove(event: PartyEvent) {
		try {
			await eventService.remove(event.slug);
			toasts.show(`${event.title} is off the program.`);
		} catch (error) {
			toasts.show(problemMessageOf(error), 'warning');
		}
	}
</script>

<svelte:head>
	<title>Events · Admin · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<a href="/admin" class="link-row back-link"><Icon name="arrow-left" /> Host tools</a>
	<PageHeader
		title="The program"
		signpost="{dayAndDate(party.startsAt)}, {time(party.startsAt)} to {time(party.endsAt)}"
	>
		Everything on the night, in running order. Events are kept as time after the doors open, so moving the
		party moves them all.
	</PageHeader>

	<HostGate>
		<div class="program-actions">
			<Button href="/admin/events/new" startIcon="plus">Add an event</Button>
			<a href="/admin/party" class="link-row">Party dates <Icon name="arrow-right" /></a>
		</div>

		{#if hasSameMinuteEvents(events)}
			<p class="order-note">
				Some events start at the same minute. Their arrows set which one is listed first; everything else
				follows its start time.
			</p>
		{/if}

		{#if events.length === 0}
			<p class="empty-line">Nothing on the program yet. Add the first thing that happens when the doors open.</p>
		{:else}
			<ol class="hairline-list program-list">
				{#each events as event, index (event.slug)}
					{@const choices = reorderChoicesAt(events, index)}
					<AdminEventRow
						{event}
						canMoveUp={choices.canMoveUp}
						canMoveDown={choices.canMoveDown}
						onMove={(direction) => move(event.slug, direction)}
						onRemove={() => remove(event)}
					/>
				{/each}
			</ol>
		{/if}
	</HostGate>
</div>

<style>
	.back-link {
		margin-bottom: clamp(24px, 5vw, 40px);
	}

	.program-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 16px 28px;
		margin-bottom: 28px;
	}

	.order-note {
		margin: 0 0 16px;
		max-width: 56ch;
		font-size: 0.92rem;
		color: var(--tcz-text-soft);
	}

	.program-list {
		border-top: 1px solid var(--tcz-edge);
	}
</style>
