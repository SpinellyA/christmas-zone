<!-- Host tool: the Secret Santa (manito-manita) budget, in the Host's own words ("₱500 to ₱800"). -->
<script lang="ts">
	import { liveParty, toasts } from '#lib/app/appState.svelte.ts';
	import { partyService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { ApiProblem, problemMessageOf } from '#lib/shared/http/apiProblem.ts';

	let { giftBudget }: { giftBudget: string } = $props();

	// svelte-ignore state_referenced_locally
	let text = $state(giftBudget);
	let error: string | null = $state(null);

	async function save(event: SubmitEvent) {
		event.preventDefault();
		error = null;
		if (!text.trim()) {
			error = 'Type a budget.';
			return;
		}
		try {
			const saved = await partyService.setGiftBudget(text);
			liveParty.set(saved);
			text = saved.giftBudget;
			toasts.show(`The gift budget is now ${saved.giftBudget}.`, 'success');
		} catch (problem) {
			const fieldError = problem instanceof ApiProblem ? problem.fieldErrors.giftBudget?.[0] : null;
			error = fieldError ?? problemMessageOf(problem);
		}
	}
</script>

<form onsubmit={save} novalidate>
	<TextField
		label="Gift budget"
		required
		maxlength={40}
		hint="Shown to everyone as you type it, like ₱500 or ₱500 to ₱800."
		bind:value={text}
		{error}
	/>
	<div><Button type="submit" variant="outlined">Save the budget</Button></div>
</form>
