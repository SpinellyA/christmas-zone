<!--
	Tank: choose to pay a set amount (at least the fair share, at most the whole tab), and everyone else's share drops.
	The effect shows as you type, worked out with the same maths the server uses, before anything is saved. Going back
	to an even split is one tap. A tank that's fallen below a grown fair share is set aside: it says so plainly.
-->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import Money from '#lib/components/Money.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { pesosFromInput } from './pesos.ts';
	import type { Tab, TabMember } from './tab.ts';
	import { tankPreview } from './tankPreview.ts';

	interface Props {
		tab: Tab;
		me: TabMember;
		onSave: (tankAmount: number | null) => Promise<string | null>;
	}

	let { tab, me, onSave }: Props = $props();

	// svelte-ignore state_referenced_locally
	let amountText = $state(String(me.tankAmount ?? tab.fairShare));
	let problem: string | null = $state(null);
	let isSaving = $state(false);

	const amount = $derived(pesosFromInput(amountText));
	const preview = $derived(amount === null ? null : tankPreview(tab, me.participant.slug, amount));
	const isTanking = $derived(me.tankAmount !== null && me.tankActive);
	const isUnchanged = $derived(amount !== null && amount === me.tankAmount && me.tankActive);

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (amount === null) {
			problem = 'A tank is a whole number of pesos, like 2000.';
			return;
		}
		isSaving = true;
		problem = await onSave(amount);
		isSaving = false;
	}

	async function evenSplit() {
		isSaving = true;
		problem = await onSave(null);
		isSaving = false;
		amountText = String(tab.fairShare);
	}
</script>

<section class="tank" aria-labelledby="tank-title">
	<h2 id="tank-title" class="tank-title">Tank it</h2>
	{#if tab.locked}
		<p class="tank-lede">Tanks can't change while the Host has the tab locked.</p>
		{#if isTanking}
			<p class="tank-state">You're tanking <Money amount={me.tankAmount ?? 0} />.</p>
		{/if}
	{:else if tab.total === 0}
		<p class="tank-lede">There's nothing on the tab to tank yet.</p>
	{:else}
		<p class="tank-lede">
			Feeling generous? Pay a set amount, at least the fair share of <Money amount={tab.fairShare} size="small" />, and
			everyone else's share drops. Totally optional.
		</p>

		{#if me.tankAmount !== null && !me.tankActive}
			<p class="tank-state tank-state--inactive">
				Your tank of <Money amount={me.tankAmount} size="small" /> is below the new fair share, so you're splitting
				evenly for now. Set a new amount to tank again.
			</p>
		{:else if isTanking}
			<p class="tank-state">You're tanking <Money amount={me.tankAmount ?? 0} />. Thank you.</p>
		{/if}

		<form class="tank-form" onsubmit={save} novalidate>
			<TextField label="I'll pay, in pesos" inputmode="numeric" maxlength={9} bind:value={amountText} />
			{#if preview}
				<p class="tank-preview" aria-live="polite">
					{#if preview.problem}
						{preview.problem}
					{:else if preview.othersShare}
						Everyone else's share drops to
						<Money amount={preview.othersShare.low} />{#if preview.othersShare.high !== preview.othersShare.low}–<Money
								amount={preview.othersShare.high}
							/>{/if}.
					{:else}
						You'd cover the whole tab.
					{/if}
				</p>
			{/if}
			{#if problem}<FormProblem message={problem} />{/if}
			<div class="tank-actions">
				<Button type="submit" variant="outlined" disabled={isSaving || isUnchanged || preview?.problem != null}>
					{isTanking ? 'Change my tank' : 'Tank this amount'}
				</Button>
				{#if me.tankAmount !== null}
					<Button variant="text" onclick={evenSplit} disabled={isSaving}>Back to an even split</Button>
				{/if}
			</div>
		</form>
	{/if}
</section>

<style>
	.tank {
		display: grid;
		gap: 12px;
		padding-top: 22px;
		border-top: 1px solid var(--tcz-edge);
	}

	.tank-title {
		margin: 0;
		font-size: 1.3rem;
		font-weight: 800;
		letter-spacing: -0.01em;
	}

	.tank-lede {
		margin: 0;
		max-width: 52ch;
		line-height: 1.55;
		color: var(--tcz-text-soft);
	}

	.tank-state {
		margin: 0;
		font-weight: 700;
	}

	.tank-state--inactive {
		max-width: 52ch;
		font-weight: 600;
		color: var(--tcz-text-soft);
	}

	.tank-form {
		display: grid;
		gap: 12px;
		max-width: 420px;
	}

	.tank-preview {
		margin: 0;
		font-weight: 600;
	}

	.tank-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
	}
</style>
