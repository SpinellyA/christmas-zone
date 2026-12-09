<!--
	Six code boxes, set as two groups of three like a plate number. Under the hood it's one real <input>, stretched
	invisibly over the boxes, so phones show the number pad, paste works ("123 456" too), and screen readers see
	a single labelled field. Each typed digit switches its box on.
-->
<script lang="ts">
	import { CODE_LENGTH, cleanCode, codeBoxState } from './codeDigits.ts';

	interface Props {
		value: string;
		label?: string;
		/** The id of the message that explains a wrong code, read out with the field. */
		describedBy?: string;
		invalid?: boolean;
		disabled?: boolean;
		/** Put the cursor here when the page opens. */
		autofocus?: boolean;
	}

	let {
		value = $bindable(),
		label = 'Invite code',
		describedBy,
		invalid = false,
		disabled = false,
		autofocus = false
	}: Props = $props();
	const inputId = $props.id();

	function onInput(event: Event & { currentTarget: HTMLInputElement }) {
		value = cleanCode(event.currentTarget.value);
		event.currentTarget.value = value;
	}

	function focusOnMount(input: HTMLInputElement) {
		if (autofocus) {
			input.focus();
		}
	}
</script>

<div class="code" class:code--invalid={invalid}>
	<label class="code-label" for={inputId}>{label} <span class="code-hint">6 digits</span></label>
	<div class="code-field">
		<input
			id={inputId}
			class="code-input"
			type="text"
			inputmode="numeric"
			pattern="[0-9]*"
			autocomplete="one-time-code"
			spellcheck="false"
			aria-invalid={invalid}
			aria-describedby={describedBy}
			{disabled}
			{value}
			oninput={onInput}
			use:focusOnMount
		/>
		<div class="code-boxes" aria-hidden="true">
			{#each { length: CODE_LENGTH }, index (index)}
				{@const state = codeBoxState(value, index)}
				<span class="code-box code-box--{state}">
					{#if state === 'filled'}<span class="code-digit data">{value[index]}</span>{/if}
				</span>
			{/each}
		</div>
	</div>
</div>

<style>
	.code {
		width: 100%;
	}

	.code-label {
		display: block;
		margin-bottom: 10px;
		font-size: 0.9rem;
		font-weight: 700;
		color: var(--tcz-text-soft);
	}

	.code-hint {
		margin-left: 4px;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.code-field {
		position: relative;
		width: min(100%, 400px);
	}

	/* The real input covers the boxes but is invisible. 16px font stops iPhones zooming in. */
	.code-input {
		position: absolute;
		inset: 0;
		width: 100%;
		opacity: 0;
		font-size: 16px;
		color: transparent;
		caret-color: transparent;
		cursor: text;
	}

	.code-input:disabled {
		cursor: wait;
	}

	/* Two plates of three, with a wider gap between them. */
	.code-boxes {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr)) 8px repeat(3, minmax(0, 1fr));
		gap: clamp(6px, 2vw, 10px);
	}

	.code-box:nth-child(4) {
		grid-column: 5;
	}

	/* Each box is a dark lamp socket; a digit switches it on. */
	.code-box {
		display: grid;
		place-items: center;
		aspect-ratio: 5 / 6;
		max-height: 72px;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: var(--tcz-radius-control);
		background: var(--tcz-sky);
		transition: border-color 0.2s;
	}

	.code-box--filled {
		border-color: var(--tcz-text-soft);
	}

	.code-digit {
		font-size: clamp(1.4rem, 6vw, 1.9rem);
		font-weight: 500;
		line-height: 1;
		color: var(--tcz-text);
		animation: digit-on 0.3s steps(1, end);
	}

	@keyframes digit-on {
		0% {
			opacity: 0.3;
		}
		40% {
			opacity: 1;
		}
		60% {
			opacity: 0.5;
		}
		100% {
			opacity: 1;
		}
	}

	/* When the field has focus, the box you're about to fill is outlined in city white. */
	.code-field:focus-within .code-box--next {
		border-color: var(--tcz-city);
		box-shadow: inset 0 0 0 1px var(--tcz-city);
	}

	/* A wrong code: the filled boxes dim back down to the slate of a light that's off. */
	.code--invalid .code-box {
		border-color: var(--tcz-slate-bright);
	}

	.code--invalid .code-digit {
		color: var(--tcz-text-faint);
	}

	@media (prefers-reduced-motion: reduce) {
		.code-digit {
			animation: none;
		}
	}
</style>
