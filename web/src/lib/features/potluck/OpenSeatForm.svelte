<!--
	Open a seat in a category: say what the table needs ("Garlic rice", "Ice, 4 bags") and roughly what it costs.
	Anyone can open one (even while the tab is locked); someone claims it after, maybe you.
-->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { pesosFromInput } from '#lib/features/tab/pesos.ts';
	import { seatProblem } from './potluckRules.ts';
	import type { NewSeat } from './potluckService.ts';

	interface Props {
		category: string;
		/** Saves; answers a message when the server said no (the form keeps what was typed). */
		onOpen: (seat: NewSeat) => Promise<string | null>;
		onCancel: () => void;
	}

	let { category, onOpen, onCancel }: Props = $props();

	let label = $state('');
	let priceText = $state('');
	let errors: { label?: string; price?: string } = $state({});
	let problem: string | null = $state(null);
	let isSaving = $state(false);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		const price = pesosFromInput(priceText);
		const check = seatProblem(label, price);
		errors = check ? { [check.field]: check.message } : {};
		if (check || price === null) {
			return;
		}
		isSaving = true;
		problem = await onOpen({ category, label: label.trim(), price });
		isSaving = false;
	}
</script>

<form class="open-seat" onsubmit={submit} novalidate>
	<div class="open-seat-fields">
		<TextField
			label="What the table needs"
			required
			maxlength={60}
			placeholder={category === 'Ice & Utilities' ? 'Ice, 4 bags' : 'Garlic rice'}
			autofocus
			bind:value={label}
			error={errors.label}
		/>
		<TextField
			label="About how much, in pesos"
			required
			inputmode="numeric"
			maxlength={9}
			placeholder="500"
			bind:value={priceText}
			error={errors.price}
		/>
	</div>
	{#if problem}<FormProblem message={problem} />{/if}
	<div class="open-seat-actions">
		<Button type="submit" disabled={isSaving}>Open the seat</Button>
		<Button variant="text" onclick={onCancel}>Cancel</Button>
	</div>
</form>

<style>
	.open-seat {
		display: grid;
		gap: 12px;
		padding: 16px 0 4px;
		border-top: 1px solid var(--tcz-edge);
	}

	.open-seat-fields {
		display: grid;
		gap: 12px;
	}

	@media (min-width: 600px) {
		.open-seat-fields {
			grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
		}
	}

	.open-seat-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
</style>
