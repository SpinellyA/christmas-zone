<!--
	Admin → Party dates (Host only): the night's date, when the doors open and when it ends (an end earlier than the
	start is after midnight). Before saving, "Everything moves with it" shows where each event lands, and flags any
	that would start after the new end (the server refuses that until it's moved). Saving moves the countdown, the
	city's build and the program on every open page.
-->
<script lang="ts">
	import { liveParty, toasts } from '#lib/app/appState.svelte.ts';
	import { eventService, partyService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import HostGate from '#lib/features/admin/HostGate.svelte';
	import { shiftedProgram } from '#lib/features/events/eventShift.ts';
	import { followProgram } from '#lib/features/events/followProgram.ts';
	import type { PartyEvent } from '#lib/features/events/partyEvent.ts';
	import { draftOfPartyDates, endsNextDay, partyDatesFrom } from '#lib/features/party/partyDatesDraft.ts';
	import { ApiProblem, problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import { DAY } from '#lib/shared/time/duration.ts';
	import { dayAndDate, time, ZONE_LABEL } from '#lib/shared/time/partyTime.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let freshEvents: readonly PartyEvent[] | null = $state(null);
	// svelte-ignore state_referenced_locally
	let draft = $state(draftOfPartyDates(liveParty.or(data.party)));
	let endError: string | null = $state(null);
	let problem: string | null = $state(null);
	let isSaving = $state(false);

	const party = $derived(liveParty.or(data.party));
	const events = $derived(freshEvents ?? data.events);
	const proposed = $derived(partyDatesFrom(draft));
	const isChanged = $derived(
		proposed !== null && (proposed.startsAt !== party.startsAt || proposed.endsAt !== party.endsAt)
	);
	const preview = $derived(proposed ? shiftedProgram(events, proposed.startsAt, proposed.endsAt) : []);
	const stranded = $derived(preview.filter((row) => row.startsAfterEnd));
	const shiftLine = $derived(proposed ? shiftSentence(proposed.startsAt - party.startsAt) : '');

	$effect(() => followProgram(eventService, (fresh) => (freshEvents = fresh)));

	function shiftSentence(shift: number): string {
		if (shift === 0) {
			return 'The start stays put, so every event keeps its time.';
		}
		const days = Math.round(Math.abs(shift) / DAY);
		const direction = shift > 0 ? 'later' : 'earlier';
		if (Math.abs(shift) % DAY === 0) {
			return `Everything moves ${days} ${days === 1 ? 'day' : 'days'} ${direction}.`;
		}
		const minutes = Math.round(Math.abs(shift) / 60000);
		const hours = Math.floor(minutes / 60);
		const rest = minutes % 60;
		const amount = [hours ? `${hours} h` : '', rest ? `${rest} min` : ''].filter(Boolean).join(' ');
		return `Everything moves ${amount} ${direction}, and keeps its place after the doors open.`;
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		endError = null;
		problem = null;
		if (!proposed) {
			problem = 'Pick a date, a start and an end.';
			return;
		}
		isSaving = true;
		try {
			const saved = await partyService.setDates(proposed.startsAt, proposed.endsAt);
			liveParty.set(saved);
			draft = draftOfPartyDates(saved);
			toasts.show(`The party is now ${dayAndDate(saved.startsAt)}, ${time(saved.startsAt)}. Everything moved with it.`, 'success');
		} catch (error) {
			const fieldError = error instanceof ApiProblem ? (error.fieldErrors.endsAt?.[0] ?? null) : null;
			if (fieldError) {
				endError = fieldError;
			} else {
				problem = problemMessageOf(error);
			}
		} finally {
			isSaving = false;
		}
	}
</script>

<svelte:head>
	<title>Party dates · Admin · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<a href="/admin" class="link-row back-link"><Icon name="arrow-left" /> Host tools</a>
	<PageHeader title="Party dates" signpost="Now {dayAndDate(party.startsAt)}, {time(party.startsAt)} to {time(party.endsAt)} {ZONE_LABEL}">
		Move the night and everything moves with it: the countdown, the city, and every event, which keeps its
		place after the doors open.
	</PageHeader>

	<HostGate>
		<div class="dates-layout">
			<form class="dates-form" onsubmit={save} novalidate>
				<TextField label="The night of" type="date" required bind:value={draft.date} />
				<div class="dates-row">
					<TextField label="Doors open" type="time" required bind:value={draft.startClock} />
					<TextField label="Ends" type="time" required bind:value={draft.endClock} error={endError} />
				</div>
				{#if proposed}
					<p class="dates-hint">
						{dayAndDate(proposed.startsAt)}, <span class="data">{time(proposed.startsAt)}</span> to
						{endsNextDay(draft) ? `${dayAndDate(proposed.endsAt)}, ` : ''}<span class="data">{time(proposed.endsAt)}</span>{endsNextDay(draft)
							? ', after midnight'
							: ''}.
					</p>
				{/if}
				{#if problem}<FormProblem message={problem} />{/if}
				<div>
					<Button type="submit" disabled={!isChanged || isSaving}>
						{isSaving ? 'Moving…' : 'Move the party'}
					</Button>
				</div>
			</form>

			<section class="moves" aria-labelledby="moves-title">
				<h2 id="moves-title" class="moves-title">Everything moves with it</h2>
				<p class="moves-lede">{isChanged ? shiftLine : 'Change a date or a time to see where each event lands.'}</p>
				{#if stranded.length > 0 && !problem}
					<FormProblem
						message="{stranded[0].title} would start after the new end. Move it earlier first, or end the party later."
					/>
				{/if}
				<ol class="hairline-list moves-list">
					{#each preview as row (row.slug)}
						<li class="move-row" class:move-row--stranded={row.startsAfterEnd}>
							<span class="move-title">{row.title}</span>
							<span class="move-times data">
								{#if isChanged && row.from !== row.to}
									<span class="move-from">{time(row.from)}</span>
									<Icon name="arrow-right" size={14} />
								{/if}
								<span class="move-to">{time(row.to)}</span>
							</span>
							{#if isChanged && dayAndDate(row.from) !== dayAndDate(row.to)}
								<span class="move-day">{dayAndDate(row.to)}</span>
							{/if}
						</li>
					{/each}
				</ol>
			</section>
		</div>
	</HostGate>
</div>

<style>
	.back-link {
		margin-bottom: clamp(24px, 5vw, 40px);
	}

	.dates-layout {
		display: grid;
		gap: 56px;
	}

	@media (min-width: 900px) {
		.dates-layout {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			gap: 64px;
			align-items: start;
		}
	}

	.dates-form {
		display: grid;
		gap: 16px;
		padding-top: 20px;
		border-top: 1px solid var(--tcz-edge);
	}

	.dates-row {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}

	.dates-hint {
		margin: -4px 0 0;
		font-size: 0.9rem;
		color: var(--tcz-text-soft);
	}

	.moves {
		padding-top: 20px;
		border-top: 1px solid var(--tcz-edge);
	}

	.moves-title {
		margin: 0;
		font-size: 1.2rem;
		font-weight: 800;
		letter-spacing: -0.01em;
	}

	.moves-lede {
		margin: 6px 0 16px;
		color: var(--tcz-text-soft);
	}

	.moves-list {
		margin-top: 12px;
	}

	.move-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 2px 16px;
		align-items: baseline;
		padding: 12px 0;
	}

	.move-title {
		font-weight: 700;
	}

	.move-times {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-size: 0.92rem;
		white-space: nowrap;
	}

	.move-from {
		color: var(--tcz-text-faint);
		text-decoration: line-through;
		text-decoration-color: var(--tcz-slate-bright);
	}

	.move-day {
		grid-column: 2;
		justify-self: end;
		font-size: 0.82rem;
		color: var(--tcz-text-faint);
	}

	/* Would start after the new end: a dashed underline and a hollow light, so it reads without colour. */
	.move-row--stranded .move-title {
		text-decoration: underline dashed var(--tcz-city);
		text-underline-offset: 5px;
	}
</style>
