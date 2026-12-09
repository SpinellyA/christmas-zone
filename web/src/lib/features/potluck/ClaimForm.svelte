<!--
	Claiming a seat, or changing your claim: what it really cost (optional; blank keeps the price on the seat) and
	"I've got this one" (waive it: you cover it, so it stays off The Tab). Sits right in the seat's row.
-->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import LightSwitch from '#lib/components/LightSwitch.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { pesosFromInput } from '#lib/features/tab/pesos.ts';
	import type { PotluckSeat } from './potluckSeat.ts';
	import type { SeatClaim } from './potluckService.ts';

	interface Props {
		seat: PotluckSeat;
		submitLabel: string;
		onSubmit: (claim: SeatClaim) => void;
		onCancel: () => void;
		/** Your own claim: give the seat back. */
		onRelease?: () => void;
	}

	let { seat, submitLabel, onSubmit, onCancel, onRelease }: Props = $props();

	// svelte-ignore state_referenced_locally
	let priceText = $state(String(seat.price));
	// svelte-ignore state_referenced_locally
	let waive = $state(seat.waived);
	let priceError: string | null = $state(null);
	let form: HTMLFormElement | undefined = $state();

	// On a phone the form can open right above the tab bar; bring all of it into view.
	$effect(() => {
		form?.scrollIntoView({ block: 'nearest' });
	});

	function submit(event: SubmitEvent) {
		event.preventDefault();
		const trimmed = priceText.trim();
		const price = trimmed === '' ? null : pesosFromInput(trimmed);
		if (trimmed !== '' && price === null) {
			priceError = 'A price is a whole number of pesos, like 1200.';
			return;
		}
		priceError = null;
		onSubmit({ waive, price: price === seat.price ? null : price });
	}
</script>

<form class="claim-form" onsubmit={submit} bind:this={form} novalidate>
	<TextField
		label="What it costs, in pesos"
		inputmode="numeric"
		maxlength={9}
		hint="Change it if the real price is different."
		bind:value={priceText}
		error={priceError}
	/>
	<LightSwitch
		label="I've got this one"
		hint={waive ? "Waived: you're covering it, so it stays off The Tab." : 'Leave it off to put the price on The Tab.'}
		bind:checked={waive}
	/>
	<div class="claim-actions">
		<Button type="submit">{submitLabel}</Button>
		<Button variant="text" onclick={onCancel}>Cancel</Button>
		{#if onRelease}
			<Button variant="text" onclick={onRelease}>Give it back</Button>
		{/if}
	</div>
</form>

<style>
	.claim-form {
		display: grid;
		gap: 10px;
		width: 100%;
		max-width: 420px;
		padding-top: 4px;
	}

	.claim-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 10px;
	}
</style>
