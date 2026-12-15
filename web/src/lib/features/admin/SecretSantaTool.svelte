<!--
	Host tool: the Secret Santa schedule. Set when the names are drawn (before the party; wishlists lock then), draw
	now instead, or draw again (asked first: everyone gets a new match). The state override sets it by hand; the
	server's own schedule then leaves it alone. If the draw date has passed with too few people in, it says why.
-->
<script lang="ts">
	import { liveClock, toasts } from '#lib/app/appState.svelte.ts';
	import { secretSantaService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import ChipGroup from '#lib/components/ChipGroup.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import {
		dateTimeInputOf,
		instantFromDateTimeInput
	} from '#lib/features/secret-santa/drawDateInput.ts';
	import type { SantaStatus } from '#lib/features/secret-santa/santaStatus.ts';
	import {
		secretSantaStates,
		type SecretSantaState
	} from '#lib/features/secret-santa/secretSantaState.ts';
	import { ApiProblem, problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import { dateAndTime, ZONE_LABEL } from '#lib/shared/time/partyTime.ts';
	import AdminTool from './AdminTool.svelte';
	import GiftBudgetForm from './GiftBudgetForm.svelte';
	import HostMatches from './HostMatches.svelte';

	let { giftBudget }: { giftBudget: string } = $props();

	let status = $state<SantaStatus | null>(null);
	let drawText = $state('');
	let dateError: string | null = $state(null);
	let problem: string | null = $state(null);
	let isConfirmingRedraw = $state(false);

	const stateOptions = secretSantaStates.map((option) => ({
		value: option.state,
		label: option.label
	}));
	const drawPassed = $derived(status !== null && liveClock.now >= status.drawAt);

	$effect(() => {
		const refresh = async () => {
			status = await secretSantaService.getStatus();
			drawText = dateTimeInputOf(status.drawAt);
		};
		refresh();
		return secretSantaService.onStateChanged(refresh);
	});

	// On the date, the names are drawn by the server's own schedule (the mock follows the party clock): read again.
	// Once per draw date, so a held-up draw (too few people) doesn't ask over and over.
	let checkedDrawAt: number | null = null;
	$effect(() => {
		if (status?.state === 'NotDrawn' && drawPassed && checkedDrawAt !== status.drawAt) {
			checkedDrawAt = status.drawAt;
			void secretSantaService.getStatus().then((fresh) => (status = fresh));
		}
	});

	async function saveDate(event: SubmitEvent) {
		event.preventDefault();
		dateError = null;
		problem = null;
		const drawAt = instantFromDateTimeInput(drawText);
		if (drawAt === null) {
			dateError = 'Pick when the names are drawn.';
			return;
		}
		try {
			status = await secretSantaService.setDrawDate(drawAt);
			toasts.show(`Names will be drawn on ${dateAndTime(drawAt)} ${ZONE_LABEL}.`, 'success');
		} catch (error) {
			const fieldError =
				error instanceof ApiProblem ? (error.fieldErrors.drawAt?.[0] ?? null) : null;
			dateError = fieldError ?? null;
			problem = fieldError ? null : problemMessageOf(error);
		}
	}

	async function drawNow() {
		isConfirmingRedraw = false;
		problem = null;
		try {
			await secretSantaService.draw();
			toasts.show(
				'Names drawn. Everyone can see their match, and wishlists are locked.',
				'success'
			);
		} catch (error) {
			problem = problemMessageOf(error);
		}
	}

	async function setState(next: SecretSantaState) {
		problem = null;
		try {
			await secretSantaService.setState(next);
			const label = secretSantaStates.find((option) => option.state === next)?.label ?? next;
			toasts.show(`Secret Santa is now: ${label.toLowerCase()}.`);
		} catch (error) {
			problem = problemMessageOf(error);
		}
	}
</script>

<AdminTool
	title="Secret Santa"
	help="Names are drawn by themselves on the draw date, among everyone who has joined, and wishlists lock then. The circle is revealed when the gift exchange starts."
>
	{#if status}
		<p class="santa-now">
			{#if status.state === 'NotDrawn'}
				<span class="santa-light santa-light--waiting" aria-hidden="true"></span>
				Not drawn yet. {drawPassed
					? 'The draw date has passed.'
					: `Draws on ${dateAndTime(status.drawAt)} ${ZONE_LABEL}.`}
			{:else if status.state === 'Drawn'}
				<span class="santa-light" aria-hidden="true"></span>
				Drawn. Everyone has their match; wishlists are locked.
			{:else}
				<span class="santa-light" aria-hidden="true"></span>
				Revealed. The whole circle is showing.
			{/if}
		</p>
		{#if status.drawBlockedReason}
			<FormProblem message={status.drawBlockedReason} />
		{/if}

		<form class="santa-date" onsubmit={saveDate} novalidate>
			<TextField
				label="Draw date"
				type="datetime-local"
				required
				hint="Manila time. It has to be before the party starts."
				bind:value={drawText}
				error={dateError}
			/>
			<div><Button type="submit" variant="outlined">Save the draw date</Button></div>
		</form>

		<GiftBudgetForm {giftBudget} />

		<div class="santa-actions">
			{#if status.state === 'NotDrawn'}
				<Button onclick={drawNow}>Draw now</Button>
			{:else if status.state === 'Drawn' && !isConfirmingRedraw}
				<Button variant="outlined" onclick={() => (isConfirmingRedraw = true)}>Draw again</Button>
			{/if}
		</div>
		{#if isConfirmingRedraw}
			<div class="santa-confirm" role="group" aria-label="Draw again?">
				<p class="santa-confirm-text">
					Draw again? Everyone gets a new match, including anyone who's already shopping.
				</p>
				<div class="santa-actions">
					<Button onclick={drawNow}>Draw again</Button>
					<Button variant="text" onclick={() => (isConfirmingRedraw = false)}>
						Keep the matches
					</Button>
				</div>
			</div>
		{/if}

		{#if status.state !== 'NotDrawn'}<HostMatches />{/if}

		<div class="santa-override">
			<span class="santa-override-label">Set the state by hand</span>
			<ChipGroup
				label="Secret Santa state"
				options={stateOptions}
				bind:value={() => status?.state ?? 'NotDrawn', setState}
			/>
		</div>
		{#if problem}<FormProblem message={problem} />{/if}
	{/if}
</AdminTool>

<style>
	.santa-now {
		display: flex;
		align-items: baseline;
		gap: 10px;
		margin: 0;
		font-weight: 700;
	}

	.santa-light {
		width: 8px;
		height: 8px;
		flex: none;
		border-radius: 50%;
		background: var(--tcz-led);
		transform: translateY(-1px);
	}

	.santa-light--waiting {
		border: 1px solid var(--tcz-city);
		background: none;
	}

	.santa-date {
		margin-top: 6px;
	}

	.santa-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
	}

	.santa-confirm {
		display: grid;
		gap: 10px;
		padding: 14px 0;
		border-block: 1px dashed var(--tcz-slate-bright);
	}

	.santa-confirm-text {
		margin: 0;
		font-weight: 700;
	}

	.santa-override {
		display: grid;
		gap: 4px;
		margin-top: 8px;
	}

	.santa-override-label {
		font-size: 0.88rem;
		font-weight: 700;
		color: var(--tcz-text-soft);
	}
</style>
