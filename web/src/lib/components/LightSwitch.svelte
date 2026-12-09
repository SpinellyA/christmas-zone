<!--
	An on/off choice drawn as a light: a native checkbox (so it's a real, focusable switch), shown as a small round
	light that's on (lit city-white) or off (a ring). The words say what "on" means; a hint under them says what
	follows. Used for the potluck's Waive ("I've got this one").
-->
<script lang="ts">
	interface Props {
		label: string;
		checked: boolean;
		hint?: string;
		disabled?: boolean;
	}

	let { label, checked = $bindable(), hint, disabled = false }: Props = $props();
	const id = $props.id();
</script>

<label class="switch" class:switch--on={checked} class:switch--disabled={disabled} for={id}>
	<input
		{id}
		class="visually-hidden"
		type="checkbox"
		role="switch"
		bind:checked
		{disabled}
		aria-describedby={hint ? `${id}-hint` : undefined}
	/>
	<span class="switch-light" aria-hidden="true"></span>
	<span class="switch-text">
		<span class="switch-label">{label}</span>
		{#if hint}<span id="{id}-hint" class="switch-hint">{hint}</span>{/if}
	</span>
</label>

<style>
	.switch {
		display: inline-flex;
		align-items: flex-start;
		gap: 12px;
		min-height: 44px;
		padding: 6px 0;
		cursor: pointer;
	}

	.switch-light {
		width: 18px;
		height: 18px;
		flex: none;
		margin-top: 1px;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: 50%;
		transition:
			background-color 0.2s var(--tcz-ease),
			border-color 0.2s var(--tcz-ease);
	}

	.switch:hover .switch-light {
		border-color: var(--tcz-city);
	}

	/* On: the light inside the ring switches on. */
	.switch-light {
		display: grid;
		place-items: center;
	}

	.switch-light::after {
		content: '';
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: transparent;
		transition: background-color 0.2s var(--tcz-ease);
	}

	.switch--on .switch-light {
		border-color: var(--tcz-city);
	}

	.switch--on .switch-light::after {
		background: var(--tcz-city);
	}

	.switch:has(input:focus-visible) {
		outline: 2px solid var(--tcz-city);
		outline-offset: 3px;
		border-radius: 2px;
	}

	.switch-text {
		display: grid;
		gap: 2px;
	}

	.switch-label {
		font-weight: 700;
		color: var(--tcz-text);
	}

	.switch-hint {
		font-size: 0.85rem;
		color: var(--tcz-text-faint);
	}

	.switch--disabled {
		cursor: not-allowed;
		opacity: 0.55;
	}
</style>
