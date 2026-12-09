<!--
	A row of filters where exactly one is selected (Everyone / Crew). Each option is a light:
	the chosen one is switched on, the others are dark rings.
	Built on native radio buttons, so arrow keys, focus and screen readers work for free.
-->
<script lang="ts" generics="T extends string">
	interface Props {
		label: string;
		options: readonly { value: T; label: string }[];
		value: T;
	}

	let { label, options, value = $bindable() }: Props = $props();
	const groupName = $props.id();
</script>

<fieldset class="chips">
	<legend class="visually-hidden">{label}</legend>
	{#each options as option (option.value)}
		<label class="chip" class:chip--selected={option.value === value}>
			<input
				class="visually-hidden"
				type="radio"
				name={groupName}
				value={option.value}
				bind:group={value}
			/>
			<span class="chip-light" aria-hidden="true"></span>
			{option.label}
		</label>
	{/each}
</fieldset>

<style>
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 24px;
		margin: 0;
		padding: 0;
		border: 0;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		min-height: 40px;
		color: var(--tcz-text-soft);
		font-size: 0.95rem;
		font-weight: 700;
		cursor: pointer;
		transition: color 0.2s var(--tcz-ease);
	}

	.chip-light {
		width: 9px;
		height: 9px;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: 50%;
		transition:
			background-color 0.2s,
			border-color 0.2s;
	}

	.chip:hover {
		color: var(--tcz-text);
	}

	.chip:hover .chip-light {
		border-color: var(--tcz-city);
	}

	.chip--selected {
		color: var(--tcz-text);
	}

	.chip--selected .chip-light {
		border-color: var(--tcz-city);
		background: var(--tcz-city);
	}

	.chip:has(input:focus-visible) {
		outline: 2px solid var(--tcz-city);
		outline-offset: 4px;
		border-radius: 2px;
	}
</style>
