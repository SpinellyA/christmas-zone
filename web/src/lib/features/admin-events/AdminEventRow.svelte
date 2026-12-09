<!--
	One event in Admin → Events: its time, its kind, title and details, and the Host's actions. Edit opens the event;
	Remove asks first, right in the row ("its podium and bracket go with it"). The arrows only appear for events that
	start at the same minute as a neighbour, because that's the only time the order is the Host's to choose.
-->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import { eventMetaLine } from '#lib/features/events/eventLabels.ts';
	import { durationLabel } from '#lib/features/events/eventTime.ts';
	import { eventTypeInfo } from '#lib/features/events/eventType.ts';
	import type { PartyEvent } from '#lib/features/events/partyEvent.ts';
	import { time } from '#lib/shared/time/partyTime.ts';

	interface Props {
		event: PartyEvent;
		canMoveUp: boolean;
		canMoveDown: boolean;
		onMove: (direction: 'up' | 'down') => void;
		onRemove: () => Promise<void>;
	}

	let { event, canMoveUp, canMoveDown, onMove, onRemove }: Props = $props();

	let isConfirming = $state(false);
	let isRemoving = $state(false);

	const info = $derived(eventTypeInfo(event.type));
	const loses = $derived(
		[event.results ? 'its podium' : null, event.bracket ? 'its bracket' : null].filter(Boolean).join(' and ')
	);

	async function remove() {
		isRemoving = true;
		try {
			await onRemove();
		} finally {
			isRemoving = false;
			isConfirming = false;
		}
	}
</script>

<li class="admin-event">
	<span class="admin-event-time data">{time(event.startsAt)}</span>
	<span class="admin-event-mark" aria-hidden="true"><Icon name={info.icon} size={20} /></span>
	<div class="admin-event-text">
		<a href="/admin/events/{event.slug}" class="row-title admin-event-title">{event.title}</a>
		<span class="row-meta">
			{eventMetaLine(event)} · <span class="data">{durationLabel(event.durationMinutes)}</span>{event.where
				? ` · ${event.where}`
				: ''}
		</span>
		{#if isConfirming}
			<div class="admin-event-confirm" role="group" aria-label="Remove {event.title}?">
				<p class="admin-event-question">
					Remove {event.title} from the program?{loses ? ` ${loses[0].toUpperCase()}${loses.slice(1)} go with it.` : ''}
				</p>
				<div class="admin-event-confirm-actions">
					<Button size="small" onclick={remove} disabled={isRemoving}>Remove it</Button>
					<Button variant="text" size="small" onclick={() => (isConfirming = false)}>Keep it</Button>
				</div>
			</div>
		{/if}
	</div>
	<div class="admin-event-actions">
		{#if canMoveUp}
			<IconButton icon="arrow-up" label="Put {event.title} first at {time(event.startsAt)}" onclick={() => onMove('up')} />
		{/if}
		{#if canMoveDown}
			<IconButton icon="arrow-down" label="Put {event.title} after the other at {time(event.startsAt)}" onclick={() => onMove('down')} />
		{/if}
		<IconButton icon="pencil" label="Edit {event.title}" href="/admin/events/{event.slug}" />
		<IconButton icon="trash" label="Remove {event.title}" onclick={() => (isConfirming = true)} />
	</div>
</li>

<style>
	.admin-event {
		display: grid;
		grid-template-columns: 4.6rem 22px minmax(0, 1fr);
		gap: 6px 14px;
		align-items: baseline;
		padding: 16px 0;
	}

	@media (min-width: 640px) {
		.admin-event {
			grid-template-columns: 5.6rem 22px minmax(0, 1fr) auto;
			align-items: center;
		}
	}

	.admin-event-time {
		font-size: 0.92rem;
		color: var(--tcz-text-soft);
		white-space: nowrap;
	}

	.admin-event-mark {
		display: inline-flex;
		align-self: center;
		color: var(--tcz-text-faint);
	}

	.admin-event-text {
		min-width: 0;
	}

	.admin-event-title {
		width: fit-content;
		text-decoration: none;
	}

	.admin-event-title:hover {
		text-decoration: underline;
		text-underline-offset: 6px;
		text-decoration-thickness: 1px;
	}

	/* Phones: the actions sit under the text, lined up with it. */
	.admin-event-actions {
		grid-column: 3;
		display: flex;
		flex-wrap: wrap;
		margin-left: -10px;
	}

	@media (min-width: 640px) {
		.admin-event-actions {
			grid-column: 4;
			margin-left: 0;
		}
	}

	.admin-event-confirm {
		display: grid;
		gap: 8px;
		margin-top: 12px;
		padding-top: 12px;
		border-top: 1px dashed var(--tcz-slate-bright);
	}

	.admin-event-question {
		margin: 0;
		font-weight: 700;
	}

	.admin-event-confirm-actions {
		display: flex;
		gap: 10px;
	}
</style>
