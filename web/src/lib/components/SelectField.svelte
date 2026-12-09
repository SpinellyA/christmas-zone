<!--
	A labelled dropdown, built on the native <select> so phones show their own picker.
	`placeholder` adds an empty first choice ("Pick someone") that counts as "nothing chosen yet".
-->
<script lang="ts" generics="T extends string">
	interface Props {
		label: string;
		options: readonly { value: T; label: string }[];
		value: T | '';
		placeholder?: string;
		/** Hide the label visually when the row already says what it is (keeps it for screen readers). */
		hideLabel?: boolean;
		class?: string;
	}

	let {
		label,
		options,
		value = $bindable(),
		placeholder,
		hideLabel = false,
		class: className = ''
	}: Props = $props();

	const id = $props.id();
</script>

<div class="field {className}">
	<label class="field-label" class:visually-hidden={hideLabel} for={id}>{label}</label>
	<select {id} class="field-select" bind:value>
		{#if placeholder}
			<option value="">{placeholder}</option>
		{/if}
		{#each options as option (option.value)}
			<option value={option.value}>{option.label}</option>
		{/each}
	</select>
</div>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
	}

	.field-label {
		font-size: 0.88rem;
		font-weight: 700;
		color: var(--tcz-text-soft);
	}

	.field-select {
		width: 100%;
		min-height: 46px;
		padding: 0 40px 0 14px;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: var(--tcz-radius-control);
		background:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23EEF3FF' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")
				no-repeat right 14px center,
			var(--tcz-sky);
		color: var(--tcz-text);
		font-size: 16px;
		appearance: none;
		cursor: pointer;
		transition: border-color 0.2s var(--tcz-ease);
	}

	.field-select:hover {
		border-color: var(--tcz-text-soft);
	}

	.field-select:focus {
		border-color: var(--tcz-city);
	}

	.field-select:focus-visible {
		outline: 2px solid var(--tcz-city);
		outline-offset: 3px;
	}

	.field-select option {
		background: var(--tcz-sky);
		color: var(--tcz-text);
	}
</style>
