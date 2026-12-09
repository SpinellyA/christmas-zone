<!-- Demo only (mock data): lets testers become any friend who's officially in, without a code. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { viewerSession } from '#lib/app/appState.svelte.ts';
	import Button from '#lib/components/Button.svelte';
	import { hasJoined, type Participant } from '#lib/features/participants/participant.ts';
	import { DEFAULT_VIEWER_SLUG } from '#lib/features/participants/participantSeed.ts';

	interface Props {
		people: readonly Participant[];
	}

	let { people }: Props = $props();
	const selectId = $props.id();

	let selectedSlug = $state(viewerSession.viewer?.slug ?? DEFAULT_VIEWER_SLUG);
	const joined = $derived(people.filter(hasJoined));
	const selected = $derived(joined.find((person) => person.slug === selectedSlug));

	// The saved sign-in loads after the page appears; start the picker on whoever you already are.
	$effect(() => {
		if (viewerSession.viewer) {
			selectedSlug = viewerSession.viewer.slug;
		}
	});

	async function continueAsSelected() {
		if (!selected) {
			return;
		}
		await viewerSession.becomeForDemo(selected);
		await goto('/');
	}
</script>

<section class="demo-picker" aria-labelledby="{selectId}-title">
	<p id="{selectId}-title" class="demo-picker-title">Demo: pick who you are</p>
	<div class="demo-picker-row">
		<label class="visually-hidden" for={selectId}>Who are you?</label>
		<select id={selectId} class="demo-picker-select" bind:value={selectedSlug}>
			{#each joined as person (person.slug)}
				<option value={person.slug}>{person.tag} · {person.fullName}</option>
			{/each}
		</select>
		<Button variant="outlined" onclick={continueAsSelected}>
			Continue as {selected?.tag ?? '…'}
		</Button>
	</div>
</section>

<style>
	/* Demo-only, so it's set apart by a dashed hairline and kept quiet. */
	.demo-picker {
		padding-top: 18px;
		border-top: 1px dashed var(--tcz-edge);
	}

	.demo-picker-title {
		margin: 0 0 12px;
		font-size: 0.85rem;
		color: var(--tcz-text-faint);
	}

	.demo-picker-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
	}

	.demo-picker-select {
		flex: 1 1 220px;
		min-height: 44px;
		padding: 0 36px 0 12px;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: var(--tcz-radius-control);
		background:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23EEF3FF' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")
				no-repeat right 12px center,
			var(--tcz-sky);
		color: var(--tcz-text);
		font-size: 16px;
		appearance: none;
		cursor: pointer;
	}

	.demo-picker-select:hover {
		border-color: var(--tcz-text-soft);
	}

	.demo-picker-select:focus-visible {
		border-color: var(--tcz-city);
		outline: 2px solid var(--tcz-city);
		outline-offset: 3px;
	}

	.demo-picker-select option {
		background: var(--tcz-sky);
		color: var(--tcz-text);
	}
</style>
