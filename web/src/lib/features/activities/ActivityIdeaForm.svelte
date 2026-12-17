<!-- Add an idea to the pool: a name, what kind of thing it is, and details if it needs explaining. -->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import ChipGroup from '#lib/components/ChipGroup.svelte';
	import LightSwitch from '#lib/components/LightSwitch.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { activityKinds, type ActivityKind, type NewActivityIdea } from './activityIdea.ts';

	interface Props {
		/** Saves the idea; false when it was refused, so what was typed stays. */
		onSuggest: (idea: NewActivityIdea) => Promise<boolean>;
	}

	let { onSuggest }: Props = $props();

	let title = $state('');
	let kind: ActivityKind = $state('Game');
	let details = $state('');
	let isAnonymous = $state(false);
	let isSaving = $state(false);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (isSaving || title.trim() === '') {
			return;
		}
		isSaving = true;
		if (await onSuggest({ title, kind, details, isAnonymous })) {
			title = '';
			details = '';
			isAnonymous = false;
		}
		isSaving = false;
	}
</script>

<form class="idea-form" onsubmit={submit}>
	<TextField label="What's the idea?" bind:value={title} required maxlength={80} />
	<ChipGroup label="What kind of idea is it?" options={activityKinds} bind:value={kind} />
	<TextField
		label="Details"
		hint="How it works, what we'd need, how many people."
		bind:value={details}
		multiline
		maxlength={300}
	/>
	<LightSwitch label="Stay anonymous" hint="Nobody sees it's yours, not even the Host." bind:checked={isAnonymous} />
	<div><Button type="submit" disabled={isSaving || title.trim() === ''}>Add idea</Button></div>
</form>

<style>
	.idea-form {
		display: grid;
		gap: 20px;
	}
</style>
