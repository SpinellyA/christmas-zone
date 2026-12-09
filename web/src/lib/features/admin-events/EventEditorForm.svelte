<!--
	The Host's event form. It shows only what the chosen type uses: a toast has a time, a place and a plan; a game adds
	rules, a format (and teams for a team game) and whether it scores; a tournament has rules and runs on a bracket.
	The start is a clock time on the party night: anything earlier than the party's own start is after midnight, and
	the line under the field says which day it lands on. The API's refusals land next to the field they're about.
	Laid out like the rest of the hub: groups under hairlines, never boxed.
-->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import ChipGroup from '#lib/components/ChipGroup.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import PeopleChoice from '#lib/components/PeopleChoice.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { requestFromDraft, withType, type EventDraft } from '#lib/features/events/eventDraft.ts';
	import { eventFormats, type EventFormat } from '#lib/features/events/eventFormat.ts';
	import {
		checkEventDraft,
		eventFormErrorsFrom,
		type EventFormErrors
	} from '#lib/features/events/eventFormErrors.ts';
	import type { EventRequest } from '#lib/features/events/eventRequest.ts';
	import { eventScoringLabel, type EventScoring } from '#lib/features/events/eventScoring.ts';
	import { startOnPartyNight } from '#lib/features/events/eventTime.ts';
	import { eventTypes, type EventType } from '#lib/features/events/eventType.ts';
	import { formFieldsFor, gameScorings } from '#lib/features/events/eventTypeDefaults.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import { dayAndDate, time, type Instant } from '#lib/shared/time/partyTime.ts';
	import RulesEditor from './RulesEditor.svelte';
	import TeamsEditor from './TeamsEditor.svelte';

	interface Props {
		/** The form's starting values. Key the component by event so a different event starts fresh. */
		initial: EventDraft;
		partyStartsAt: Instant;
		partyEndsAt: Instant;
		/** Who can host and be on a team: the joined. */
		people: readonly Participant[];
		submitLabel: string;
		/** Saves; throws the API's refusal, which the form puts next to its field. */
		onSubmit: (request: EventRequest) => Promise<void>;
		cancelHref: string;
	}

	let { initial, partyStartsAt, partyEndsAt, people, submitLabel, onSubmit, cancelHref }: Props = $props();

	// The form owns its copy from here on (the parent keys it by event).
	// svelte-ignore state_referenced_locally
	let draft: EventDraft = $state(structuredClone(initial));
	// svelte-ignore state_referenced_locally
	let durationText = $state(String(initial.durationMinutes));
	let errors: EventFormErrors = $state({});
	let isSaving = $state(false);

	const fields = $derived(formFieldsFor(draft.type, draft.format));
	const typeOptions = eventTypes.map((info) => ({ value: info.type, label: info.label }));
	const scoringOptions = gameScorings.map((scoring) => ({ value: scoring, label: eventScoringLabel(scoring) }));
	const resolvedStart = $derived(startOnPartyNight(draft.startClock, partyStartsAt));
	const startLine = $derived(startLineFor(resolvedStart));

	function startLineFor(start: Instant | null): string {
		if (start === null) {
			return `Party night runs ${time(partyStartsAt)} to ${time(partyEndsAt)}.`;
		}
		const pastMidnight = dayAndDate(start) !== dayAndDate(partyStartsAt);
		return `Starts ${dayAndDate(start)}, ${time(start)}${pastMidnight ? ', after midnight' : ''}. Earlier than ${time(partyStartsAt)} means the next morning.`;
	}

	function setType(type: EventType) {
		draft = withType(draft, type);
		durationText = String(draft.durationMinutes);
	}

	function setFormat(format: EventFormat) {
		draft = { ...draft, format, teams: format === 'Teams' ? draft.teams : [] };
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		draft.durationMinutes = Number(durationText.trim());
		errors = checkEventDraft(draft);
		const request = requestFromDraft(draft, partyStartsAt);
		if (Object.keys(errors).length > 0 || !request) {
			return;
		}
		isSaving = true;
		try {
			await onSubmit(request);
		} catch (error) {
			errors = eventFormErrorsFrom(error);
		} finally {
			isSaving = false;
		}
	}
</script>

<form class="event-form" onsubmit={submit} novalidate>
	<section class="form-group" aria-labelledby="basics-title">
		<h2 id="basics-title" class="form-group-title">What and when</h2>
		<TextField label="Title" required maxlength={80} bind:value={draft.title} error={errors.title} />
		<div class="form-field">
			<span class="form-label">Kind of event</span>
			<ChipGroup label="Kind of event" options={typeOptions} bind:value={() => draft.type, setType} />
			{#if errors.type}<p class="form-error">{errors.type}</p>{/if}
		</div>
		<div class="form-row">
			<TextField
				label="Starts at"
				type="time"
				required
				bind:value={draft.startClock}
				error={errors.start}
			/>
			<TextField
				label="Minutes"
				inputmode="numeric"
				required
				maxlength={3}
				bind:value={durationText}
				error={errors.duration}
			/>
		</div>
		<p class="form-hint" aria-live="polite">{startLine}</p>
		<TextField label="Where" maxlength={80} placeholder="Living room" bind:value={draft.where} error={errors.where} />
	</section>

	<section class="form-group" aria-labelledby="host-title">
		<h2 id="host-title" class="form-group-title">
			{draft.type === 'Game' || draft.type === 'Tournament' ? 'Who runs it' : 'Who hosts it'}
		</h2>
		<PeopleChoice
			label="Host or MC"
			hideLabel
			{people}
			mode="one"
			noneLabel="Nobody"
			bind:value={draft.hostSlug}
			error={errors.host}
		/>
	</section>

	<section class="form-group" aria-labelledby="plan-title">
		<h2 id="plan-title" class="form-group-title">The plan</h2>
		<TextField
			label="Agenda"
			multiline
			maxlength={2000}
			placeholder="What happens, in a sentence or two."
			bind:value={draft.agenda}
			error={errors.agenda}
		/>
		{#if fields.rules}
			<RulesEditor bind:rules={draft.rules} error={errors.rules} />
		{/if}
		<TextField
			label="What to bring"
			maxlength={200}
			placeholder="Your own controller, if you have one"
			bind:value={draft.whatToBring}
			error={errors.whatToBring}
		/>
	</section>

	{#if fields.format || fields.scoring}
		<section class="form-group" aria-labelledby="play-title">
			<h2 id="play-title" class="form-group-title">How it's played</h2>
			{#if fields.format}
				<div class="form-field">
					<span class="form-label">Format</span>
					<ChipGroup label="Format" options={eventFormats} bind:value={() => draft.format, setFormat} />
					{#if errors.format}<p class="form-error">{errors.format}</p>{/if}
				</div>
			{/if}
			{#if fields.teams}
				<TeamsEditor bind:teams={draft.teams} {people} error={errors.teams} />
			{/if}
			{#if fields.scoring}
				<div class="form-field">
					<span class="form-label">Points</span>
					<ChipGroup
						label="Points"
						options={scoringOptions}
						bind:value={() => draft.scoring, (scoring: EventScoring) => (draft.scoring = scoring)}
					/>
					{#if errors.scoring}<p class="form-error">{errors.scoring}</p>{/if}
				</div>
			{/if}
		</section>
	{:else if draft.type === 'Tournament'}
		<section class="form-group" aria-labelledby="play-title">
			<h2 id="play-title" class="form-group-title">How it's played</h2>
			<p class="form-note">
				One on one, knockout. Pick the players on the bracket once it's saved; the champion gets 5 points, the
				finalist 3 and both semi-finalists 1.
			</p>
		</section>
	{/if}

	{#if errors.general}
		<FormProblem message={errors.general} />
	{/if}

	<div class="form-actions">
		<Button type="submit" disabled={isSaving}>{isSaving ? 'Saving…' : submitLabel}</Button>
		<Button variant="text" href={cancelHref}>Cancel</Button>
	</div>
</form>

<style>
	.event-form {
		display: grid;
		gap: clamp(32px, 5vw, 44px);
		max-width: 720px;
	}

	.form-group {
		display: grid;
		gap: 16px;
		padding-top: 20px;
		border-top: 1px solid var(--tcz-edge);
	}

	.form-group-title {
		margin: 0;
		font-size: 1.2rem;
		font-weight: 800;
		letter-spacing: -0.01em;
	}

	.form-field {
		display: grid;
		gap: 4px;
	}

	.form-label {
		font-size: 0.88rem;
		font-weight: 700;
		color: var(--tcz-text-soft);
	}

	.form-row {
		display: grid;
		grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
		gap: 12px;
	}

	.form-hint {
		margin: -8px 0 0;
		font-size: 0.85rem;
		line-height: 1.45;
		color: var(--tcz-text-faint);
	}

	.form-note {
		margin: 0;
		max-width: 52ch;
		color: var(--tcz-text-soft);
	}

	.form-error {
		margin: 4px 0 0;
		font-size: 0.9rem;
		font-weight: 600;
	}

	.form-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
	}
</style>
