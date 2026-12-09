<!--
	The glow colours to pick from: the sixteen palette lights as native radios (each one named, so a screen reader
	says "Cyan" and not just "a colour"), then "Custom", the browser's own colour picker behind a hollow light.
	The picked light gets a city-white ring around it and its name is written out beside the row, so the choice
	never rests on colour alone. Used on your player card and in Admin's invite form.
-->
<script lang="ts">
	import { glowPalette, swatchOf } from './glowPalette.ts';

	interface Props {
		/** The colour picked now (`#rrggbb`), or null for "none yet" (a new invite gets a free palette colour). */
		value: string | null;
		/** A swatch was picked, or the custom picker was let go. */
		onpick: (color: string) => void;
		/** The custom picker is being dragged (preview only). */
		onpreview?: (color: string) => void;
		/** The radio group's name: unique per form on the page. */
		name: string;
		/** Read out as the group's name. */
		legend: string;
		disabled?: boolean;
	}

	let { value, onpick, onpreview, name, legend, disabled = false }: Props = $props();

	const picked = $derived(value ? swatchOf(value) : null);
	const isCustom = $derived(value !== null && picked === null);
</script>

<fieldset class="glow-swatches" {disabled}>
	<legend class="glow-swatches-legend">
		{legend}
		<span class="glow-swatches-picked">
			{#if value}
				{picked?.name ?? 'Custom'} <span class="data">{value}</span>
			{:else}
				Automatic <span class="glow-swatches-auto">(the next free colour)</span>
			{/if}
		</span>
	</legend>

	<div class="glow-swatches-row">
		{#each glowPalette as swatch (swatch.hex)}
			<label class="swatch" style:--swatch={swatch.hex} title={swatch.name}>
				<input
					class="swatch-input"
					type="radio"
					{name}
					value={swatch.hex}
					checked={value === swatch.hex}
					onchange={() => onpick(swatch.hex)}
				/>
				<span class="swatch-light" aria-hidden="true"></span>
				<span class="visually-hidden">{swatch.name}</span>
			</label>
		{/each}

		<label class="swatch swatch--custom" class:swatch--custom-on={isCustom} style:--swatch={value}>
			<input
				class="swatch-color"
				type="color"
				value={value ?? '#4c9bff'}
				oninput={(event) => onpreview?.(event.currentTarget.value)}
				onchange={(event) => onpick(event.currentTarget.value)}
			/>
			<span class="swatch-light" aria-hidden="true"></span>
			<span class="swatch-custom-label">Custom</span>
		</label>
	</div>
</fieldset>

<style>
	.glow-swatches {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}

	.glow-swatches-legend {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 12px;
		margin-bottom: 10px;
		padding: 0;
		font-size: 0.9rem;
		font-weight: 700;
		color: var(--tcz-text-soft);
	}

	.glow-swatches-picked {
		font-weight: 700;
		color: var(--tcz-text);
	}

	.glow-swatches-picked .data {
		margin-left: 4px;
		font-size: 0.85em;
		color: var(--tcz-text-faint);
	}

	.glow-swatches-auto {
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.glow-swatches-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px;
		margin-left: -8px;
	}

	/* A 40px tap target around a 20px light. */
	.swatch {
		position: relative;
		display: inline-grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 50%;
		cursor: pointer;
	}

	.swatch-input,
	.swatch-color {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}

	.swatch-light {
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: var(--swatch);
		box-shadow: 0 0 6px color-mix(in srgb, var(--swatch) 45%, transparent);
		outline: 1px solid transparent;
		outline-offset: 4px;
		transition:
			transform 0.2s var(--tcz-ease),
			outline-color 0.2s var(--tcz-ease),
			box-shadow 0.2s var(--tcz-ease);
		pointer-events: none;
	}

	.swatch:hover .swatch-light {
		transform: scale(1.15);
		box-shadow: 0 0 10px color-mix(in srgb, var(--swatch) 65%, transparent);
	}

	/* The picked light: a city-white ring around it, and a touch bigger. */
	.swatch-input:checked + .swatch-light,
	.swatch--custom-on .swatch-light {
		transform: scale(1.15);
		outline-color: var(--tcz-city);
		box-shadow: 0 0 10px color-mix(in srgb, var(--swatch) 70%, transparent);
	}

	.swatch:has(:focus-visible) {
		outline: 2px solid var(--tcz-city);
		outline-offset: 0;
	}

	/* Custom: a hollow dashed light until a custom colour is picked, then that colour. */
	.swatch--custom {
		width: auto;
		grid-auto-flow: column;
		gap: 14px;
		padding: 0 12px 0 10px;
		border-radius: var(--tcz-radius-control, 3px);
	}

	.swatch--custom .swatch-light {
		background: transparent;
		border: 1px dashed var(--tcz-slate-bright);
		box-shadow: none;
	}

	.swatch--custom-on .swatch-light {
		background: var(--swatch);
		border-style: solid;
		border-color: var(--swatch);
	}

	.swatch-custom-label {
		font-size: 0.9rem;
		font-weight: 700;
		color: var(--tcz-text-soft);
		pointer-events: none;
	}

	.swatch--custom:hover .swatch-custom-label,
	.swatch--custom-on .swatch-custom-label {
		color: var(--tcz-text);
	}

	.glow-swatches:disabled .swatch {
		cursor: default;
		opacity: 0.5;
	}

	@media (prefers-reduced-motion: reduce) {
		.swatch-light {
			transition: none;
		}
	}
</style>
