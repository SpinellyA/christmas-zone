<!--
	An event's rules as an editable numbered list: one field per rule, remove any, add another at the end.
	The numbers are the order people read them in, set like distances on a road sign.
-->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import IconButton from '#lib/components/IconButton.svelte';

	interface Props {
		rules: string[];
		error?: string | null;
	}

	let { rules = $bindable(), error = null }: Props = $props();

	const MAX_RULES = 20;
	const id = $props.id();

	function update(index: number, text: string) {
		rules = rules.map((rule, position) => (position === index ? text : rule));
	}

	function remove(index: number) {
		rules = rules.filter((_, position) => position !== index);
	}

	function add() {
		rules = [...rules, ''];
		// Put the cursor in the new rule.
		queueMicrotask(() => document.getElementById(`${id}-rule-${rules.length - 1}`)?.focus());
	}
</script>

<fieldset class="rules-editor">
	<legend class="rules-label">Rules <span class="rules-optional">(optional)</span></legend>
	{#if rules.length === 0}
		<p class="rules-empty">No rules yet. Add them in the order people should read them.</p>
	{:else}
		<ol class="rules-list">
			{#each rules as rule, index (index)}
				<li class="rule-row">
					<label class="rule-number data" for="{id}-rule-{index}">
						{String(index + 1).padStart(2, '0')}<span class="visually-hidden"> rule</span>
					</label>
					<input
						id="{id}-rule-{index}"
						class="rule-input"
						type="text"
						maxlength={200}
						value={rule}
						oninput={(event) => update(index, event.currentTarget.value)}
					/>
					<IconButton icon="trash" label="Remove rule {index + 1}" onclick={() => remove(index)} />
				</li>
			{/each}
		</ol>
	{/if}
	{#if error}<p class="rules-error">{error}</p>{/if}
	{#if rules.length < MAX_RULES}
		<div><Button variant="text" size="small" startIcon="plus" onclick={add}>Add a rule</Button></div>
	{/if}
</fieldset>

<style>
	.rules-editor {
		display: grid;
		gap: 8px;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	.rules-label {
		margin-bottom: 6px;
		padding: 0;
		font-size: 0.88rem;
		font-weight: 700;
		color: var(--tcz-text-soft);
	}

	.rules-optional {
		font-weight: 400;
		color: var(--tcz-text-faint);
	}

	.rules-empty {
		margin: 0;
		font-size: 0.92rem;
		color: var(--tcz-text-faint);
	}

	.rules-list {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.rule-row {
		display: grid;
		grid-template-columns: 2rem minmax(0, 1fr) auto;
		align-items: center;
		gap: 8px;
	}

	.rule-number {
		font-size: 0.9rem;
		color: var(--tcz-text-faint);
	}

	.rule-input {
		width: 100%;
		min-height: 44px;
		padding: 10px 12px 8px;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: var(--tcz-radius-control);
		background: var(--tcz-sky);
		color: var(--tcz-text);
		font-size: 16px;
		transition: border-color 0.2s var(--tcz-ease);
	}

	.rule-input:hover {
		border-color: var(--tcz-text-soft);
	}

	.rule-input:focus {
		border-color: var(--tcz-city);
	}

	.rules-error {
		margin: 0;
		font-size: 0.9rem;
		font-weight: 600;
	}
</style>
