<!--
	Ask one friend to swap matches with you, then wait for their answer (or take it back). A "no" never says why:
	a swap that can't work could be because they have you.
-->
<script lang="ts">
	import { santaSwapService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import SelectField from '#lib/components/SelectField.svelte';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import type { SantaSwaps } from './santaSwaps.ts';

	interface Props {
		swaps: SantaSwaps;
		viewerSlug: string;
		tagOf: (slug: string) => string;
	}

	let { swaps, viewerSlug, tagOf }: Props = $props();

	let chosenSlug = $state('');
	let isBusy = $state(false);
	let problem: string | null = $state(null);

	const outgoing = $derived(swaps.outgoing);
	const options = $derived(swaps.canAsk.map((slug) => ({ value: slug, label: tagOf(slug) })));

	async function send(action: () => Promise<void>) {
		isBusy = true;
		problem = null;
		try {
			await action();
			chosenSlug = '';
		} catch (error) {
			problem = problemMessageOf(error);
		} finally {
			isBusy = false;
		}
	}
</script>

<div class="swap-ask">
	{#if outgoing && !outgoing.wasDeclined}
		<p class="swap-status">Waiting for {tagOf(outgoing.recipientSlug)} to answer.</p>
		<div>
			<Button
				variant="outlined"
				disabled={isBusy}
				onclick={() => send(() => santaSwapService.cancel(viewerSlug, outgoing.id))}
			>
				Cancel request
			</Button>
		</div>
	{:else}
		{#if outgoing}
			<p class="swap-status">The swap with {tagOf(outgoing.recipientSlug)} didn't happen. You still have your match.</p>
		{/if}
		<p class="swap-hint">
			Trade matches with a friend: you buy for theirs, they buy for yours. They only find out who you have if they accept.
		</p>
		<div class="swap-form">
			<SelectField label="Swap with" placeholder="Pick someone" {options} bind:value={chosenSlug} class="swap-who" />
			<Button
				disabled={isBusy || chosenSlug === ''}
				onclick={() => send(() => santaSwapService.ask(viewerSlug, chosenSlug))}
			>
				Ask to swap
			</Button>
		</div>
	{/if}
	{#if problem}<FormProblem message={problem} />{/if}
</div>

<style>
	.swap-ask {
		display: grid;
		gap: 16px;
	}

	.swap-status,
	.swap-hint {
		margin: 0;
	}

	.swap-status {
		font-size: 1.15rem;
		font-weight: 700;
	}

	.swap-hint {
		max-width: 56ch;
		color: var(--tcz-text-soft);
	}

	.swap-form {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		align-items: flex-end;
	}

	.swap-form :global(.swap-who) {
		flex: 1 1 200px;
		max-width: 320px;
	}
</style>
