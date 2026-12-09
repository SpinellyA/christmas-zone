<!--
	A labelled text box sitting straight on the night sky: a slate hairline frame, city-white when focused.
	`multiline` gives a textarea. The label sits above the box (sentence case, never a floating placeholder).
	An `error` puts the message under the box behind a hollow light (a light that didn't switch on) and marks the
	box dashed, so it reads without colour.
-->
<script lang="ts">
	import type { FullAutoFill } from 'svelte/elements';

	interface Props {
		label: string;
		value: string;
		placeholder?: string;
		maxlength?: number;
		required?: boolean;
		multiline?: boolean;
		/** Puts the cursor here when the field appears (e.g. claiming a potluck seat). */
		autofocus?: boolean;
		/** Shown under the field in soft text. */
		hint?: string;
		/** What's wrong with what was typed; shown under the field. */
		error?: string | null;
		autocomplete?: FullAutoFill;
		/** "off" for gamer tags, so phones don't capitalise them. */
		autocapitalize?: 'off' | 'words' | 'sentences';
		disabled?: boolean;
		/** A clock time, a date or a date and time get the phone's own picker. */
		type?: 'text' | 'time' | 'date' | 'datetime-local';
		/** "numeric" brings up the number pad (prices). */
		inputmode?: 'text' | 'numeric';
		class?: string;
	}

	let {
		label,
		value = $bindable(),
		placeholder,
		maxlength,
		required = false,
		multiline = false,
		autofocus = false,
		hint,
		error = null,
		autocomplete = 'off',
		autocapitalize,
		disabled = false,
		type = 'text',
		inputmode,
		class: className = ''
	}: Props = $props();

	const id = $props.id();
	const describedBy = $derived(
		[hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') ||
			undefined
	);

	function focusOnMount(element: HTMLElement) {
		if (autofocus) {
			element.focus();
		}
	}
</script>

<div class="field {className}" class:field--error={error}>
	<label class="field-label" for={id}>
		{label}{#if !required}{' '}<span class="field-optional">(optional)</span>{/if}
	</label>
	{#if multiline}
		<textarea
			{id}
			class="field-box field-box--multiline"
			rows="3"
			{placeholder}
			{maxlength}
			{required}
			{disabled}
			bind:value
			{@attach focusOnMount}
			aria-invalid={error ? true : undefined}
			aria-describedby={describedBy}></textarea>
	{:else}
		<input
			{id}
			class="field-box"
			{type}
			{inputmode}
			{autocomplete}
			{autocapitalize}
			spellcheck={autocapitalize === 'off' ? false : undefined}
			{placeholder}
			{maxlength}
			{required}
			{disabled}
			bind:value
			{@attach focusOnMount}
			aria-invalid={error ? true : undefined}
			aria-describedby={describedBy}
		/>
	{/if}
	{#if hint}
		<p id="{id}-hint" class="field-hint">{hint}</p>
	{/if}
	{#if error}
		<p id="{id}-error" class="field-error">{error}</p>
	{/if}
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

	.field-optional {
		font-weight: 400;
		color: var(--tcz-text-faint);
	}

	.field-box {
		width: 100%;
		min-height: 46px;
		padding: 11px 14px 9px;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: var(--tcz-radius-control);
		background: var(--tcz-sky);
		color: var(--tcz-text);
		/* 16px stops phones zooming in when the field gets focus. */
		font-size: 16px;
		line-height: 1.4;
		transition: border-color 0.2s var(--tcz-ease);
	}

	.field-box--multiline {
		min-height: 96px;
		resize: vertical;
	}

	.field-box::placeholder {
		color: var(--tcz-text-faint);
		opacity: 1;
	}

	.field-box:hover {
		border-color: var(--tcz-text-soft);
	}

	.field-box:focus {
		border-color: var(--tcz-city);
	}

	.field-box:focus-visible {
		outline: 2px solid var(--tcz-city);
		outline-offset: 3px;
	}

	.field-box:disabled {
		color: var(--tcz-text-faint);
		cursor: not-allowed;
	}

	.field-hint {
		margin: 0;
		font-size: 0.85rem;
		color: var(--tcz-text-faint);
	}

	/* Something's wrong: a dashed frame (a light marked "check this") and the message behind a hollow light. */
	.field--error .field-box {
		border-style: dashed;
		border-color: var(--tcz-text);
	}

	.field-error {
		display: flex;
		align-items: baseline;
		gap: 9px;
		margin: 0;
		font-size: 0.9rem;
		font-weight: 600;
		line-height: 1.4;
		color: var(--tcz-text);
	}

	.field-error::before {
		content: '';
		flex: none;
		width: 7px;
		height: 7px;
		border: 1px solid var(--tcz-city);
		border-radius: 50%;
		transform: translateY(-1px);
	}
</style>
