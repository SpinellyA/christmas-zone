<!-- Host tool: the map link to the house itself. Only signed-in friends see it, on the Location page. -->
<script lang="ts">
	import { toasts } from '#lib/app/appState.svelte.ts';
	import { venueService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { ApiProblem, problemMessageOf } from '#lib/shared/http/apiProblem.ts';

	let { houseMapUrl }: { houseMapUrl: string | null } = $props();

	// svelte-ignore state_referenced_locally
	let text = $state(houseMapUrl ?? '');
	let error: string | null = $state(null);

	async function save(event: SubmitEvent) {
		event.preventDefault();
		error = null;
		try {
			await venueService.setHouseMapUrl(text.trim() || null);
			toasts.show(text.trim() ? 'House link saved.' : 'House link removed.', 'success');
		} catch (problem) {
			const fieldError =
				problem instanceof ApiProblem ? problem.fieldErrors.houseMapUrl?.[0] : null;
			error = fieldError ?? problemMessageOf(problem);
		}
	}
</script>

<form class="house-link" onsubmit={save} novalidate>
	<TextField
		label="Map link to the house"
		hint="Paste a Google Maps link. Only signed-in friends see it."
		maxlength={2000}
		bind:value={text}
		{error}
	/>
	<div><Button type="submit" variant="outlined">Save the link</Button></div>
</form>

<style>
	.house-link {
		display: grid;
		gap: 14px;
		max-width: 720px;
	}
</style>
