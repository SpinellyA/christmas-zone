<!--
	The picked person in Admin → Locations: who they are, where their exact pin is (Host only), what visitors see,
	and the three things the Host can do: drop a pin (on the map, or at its middle from the keyboard), "Lives at the
	TCZ House", or "Remove location". What just happened is said under the buttons.
-->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import { standingOf, type AdminLocationRow } from './adminLocationRow.ts';
	import type { DeskMessage } from './locationDesk.svelte.ts';

	interface Props {
		row: AdminLocationRow | null;
		message: DeskMessage | null;
		isSaving: boolean;
		onpinmiddle: () => void;
		ontogglehouse: () => void;
		onclear: () => void;
	}

	let { row, message, isSaving, onpinmiddle, ontogglehouse, onclear }: Props = $props();

	const standing = $derived(row ? standingOf(row) : null);
	const visitorsSee = $derived.by(() => {
		if (!row) {
			return '';
		}
		if (standing === 'house') {
			return 'at the TCZ House';
		}
		if (standing === 'placed') {
			return row.location ? `around ${row.location.area}` : 'working it out…';
		}
		return 'an automatic spot in the city';
	});
</script>

<section class="detail" aria-label="Picked person">
	{#if row}
		<div class="detail-who">
			<PersonAvatar person={row} size="56px" lit={row.status === 'Joined'} />
			<div class="detail-names">
				<h2 class="detail-tag">{row.tag}</h2>
				<p class="detail-name">{row.fullName}{row.status === 'Invited' ? ' · invited' : ''}</p>
			</div>
		</div>

		<p class="detail-sees" aria-live="polite">
			<span class="detail-sees-label">Visitors see</span>
			<span class="detail-sees-value">{visitorsSee}</span>
		</p>
		{#if standing === 'placed' && row.exactLat !== null && row.exactLng !== null}
			<p class="detail-exact">
				Exact pin, only you see it:
				<span class="data">{row.exactLat.toFixed(5)}, {row.exactLng.toFixed(5)}</span>
			</p>
		{/if}
		<p class="detail-help">
			{#if standing === 'placed'}
				Drag the pin to adjust it, or click the map to move it.
			{:else}
				Click the map to drop their pin. The public site only shows it blurred, about 400 m off.
			{/if}
		</p>

		<div class="detail-actions">
			<Button variant="outlined" size="small" startIcon="map-pin" onclick={onpinmiddle} disabled={isSaving}>
				Pin at the middle of the map
			</Button>
			<button
				type="button"
				class="detail-toggle"
				aria-pressed={row.livesAtHouse}
				disabled={isSaving}
				onclick={ontogglehouse}
			>
				<span class="detail-toggle-light" aria-hidden="true"></span>
				Lives at the TCZ House
			</button>
			<Button variant="text" size="small" onclick={onclear} disabled={isSaving || standing === 'unplaced'}>
				Remove location
			</Button>
		</div>
	{:else}
		<p class="detail-empty">
			Pick someone from the list to place them. Their exact pin stays here; the public site only shows the
			neighbourhood.
		</p>
	{/if}

	<p class="detail-message detail-message--{message?.tone ?? 'none'}" role="status">
		{#if message}
			<span class="detail-message-light" aria-hidden="true"></span>{message.text}
		{/if}
	</p>
</section>

<style>
	.detail {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding-bottom: 16px;
	}

	.detail-who {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	.detail-names {
		min-width: 0;
	}

	.detail-tag {
		margin: 0;
		font-size: 1.6rem;
		font-weight: 800;
		line-height: 1.05;
		letter-spacing: -0.02em;
	}

	.detail-name {
		margin: 4px 0 0;
		color: var(--tcz-text-soft);
	}

	.detail-sees {
		display: grid;
		gap: 2px;
		margin: 4px 0 0;
		padding-top: 12px;
		border-top: 1px solid var(--tcz-edge);
	}

	.detail-sees-label {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.detail-sees-value {
		font-size: 1.15rem;
		font-weight: 700;
	}

	.detail-exact {
		margin: 0;
		font-size: 0.85rem;
		color: var(--tcz-text-faint);
	}

	.detail-exact .data {
		font-family: var(--tcz-font-data);
		font-feature-settings: 'tnum';
		color: var(--tcz-text-soft);
	}

	.detail-help {
		margin: 0;
		max-width: 46ch;
		font-size: 0.92rem;
		line-height: 1.5;
		color: var(--tcz-text-soft);
	}

	.detail-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 16px;
	}

	/* A toggle said with a light: sodium when they live at the House, a hollow ring when they don't. */
	.detail-toggle {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		min-height: 36px;
		padding: 0 12px;
		border: 1px solid var(--tcz-edge-bright);
		border-radius: var(--tcz-radius-control);
		background: var(--tcz-sky);
		color: var(--tcz-text);
		font: inherit;
		font-size: 0.9rem;
		font-weight: 700;
		cursor: pointer;
		transition: border-color 0.2s var(--tcz-ease);
	}

	.detail-toggle:hover:not(:disabled) {
		border-color: var(--tcz-city);
	}

	.detail-toggle:focus-visible {
		outline: 2px solid var(--tcz-city);
		outline-offset: 3px;
	}

	.detail-toggle:disabled {
		color: var(--tcz-text-faint);
		cursor: default;
	}

	.detail-toggle-light {
		width: 9px;
		height: 9px;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: 50%;
	}

	.detail-toggle[aria-pressed='true'] {
		border-color: var(--tcz-sodium);
	}

	.detail-toggle[aria-pressed='true'] .detail-toggle-light {
		border-color: var(--tcz-sodium);
		background: var(--tcz-sodium);
		box-shadow: 0 0 8px 2px color-mix(in srgb, var(--tcz-sodium) 50%, transparent);
	}

	.detail-empty {
		margin: 0;
		max-width: 46ch;
		line-height: 1.5;
		color: var(--tcz-text-soft);
	}

	.detail-message {
		display: flex;
		align-items: baseline;
		gap: 9px;
		min-height: 1.5em;
		margin: 0;
		font-size: 0.92rem;
		line-height: 1.45;
	}

	.detail-message-light {
		flex: none;
		width: 7px;
		height: 7px;
		border-radius: 50%;
		translate: 0 -1px;
	}

	.detail-message--saved .detail-message-light {
		background: var(--tcz-led);
	}

	/* A problem: a hollow dashed light that didn't switch on, plus the words. */
	.detail-message--problem .detail-message-light {
		border: 1px dashed var(--tcz-city);
	}
</style>
