<!--
	Everyone in Admin → Locations, as a searchable list: their avatar in their colour, tag, and where they stand
	("Placed around Banilad", "At the TCZ House", "Not placed"), said with a light too. Picking a row picks them
	for the map and the buttons; it's the keyboard's way in.
-->
<script lang="ts">
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import { standingLine, standingOf, type AdminLocationRow } from './adminLocationRow.ts';

	interface Props {
		rows: readonly AdminLocationRow[];
		selectedSlug: string | null;
		query: string;
		isSaving: (slug: string) => boolean;
		onselect: (slug: string) => void;
	}

	let { rows, selectedSlug, query = $bindable(), isSaving, onselect }: Props = $props();
	const searchId = $props.id();
</script>

<div class="roster">
	<label class="roster-label" for={searchId}>Find someone</label>
	<input
		id={searchId}
		class="roster-search"
		type="search"
		bind:value={query}
		placeholder="Tag, name or area"
		autocomplete="off"
		autocapitalize="off"
		spellcheck="false"
	/>

	{#if rows.length === 0}
		<p class="roster-empty">Nobody matches "{query.trim()}". Try a tag, a name or an area like Banilad.</p>
	{:else}
		<ul class="roster-list">
			{#each rows as row (row.slug)}
				{@const standing = standingOf(row)}
				<li>
					<button
						type="button"
						class="roster-row"
						aria-pressed={row.slug === selectedSlug}
						onclick={() => onselect(row.slug)}
					>
						<PersonAvatar person={row} size="40px" />
						<span class="roster-text">
							<span class="roster-tag">{row.tag}</span>
							<span class="roster-standing">
								<span
									class="roster-light roster-light--{standing}"
									style:--person={row.color}
									aria-hidden="true"
								></span>
								{isSaving(row.slug) ? 'Saving…' : standingLine(row)}
							</span>
						</span>
						{#if row.status === 'Invited'}<span class="roster-invited">Invited</span>{/if}
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.roster {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
	}

	.roster-label {
		margin-bottom: -4px;
		font-size: 0.92rem;
		font-weight: 700;
		color: var(--tcz-text-soft);
	}

	.roster-search {
		min-height: 46px;
		padding: 11px 14px 9px;
		border: 1px solid var(--tcz-edge-bright);
		border-radius: var(--tcz-radius-control);
		background: var(--tcz-sky);
		color: var(--tcz-text);
		font: inherit;
		font-size: 1rem;
		transition: border-color 0.2s var(--tcz-ease);
	}

	.roster-search::placeholder {
		color: var(--tcz-text-faint);
	}

	.roster-search:hover {
		border-color: var(--tcz-text-soft);
	}

	.roster-search:focus {
		border-color: var(--tcz-city);
		outline: none;
	}

	.roster-search:focus-visible {
		outline: 2px solid var(--tcz-city);
		outline-offset: 3px;
	}

	.roster-list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.roster-list li {
		border-top: 1px solid var(--tcz-edge);
	}

	.roster-row {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		min-height: 64px;
		padding: 10px 8px;
		border: 0;
		border-radius: var(--tcz-radius-small);
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background-color 0.2s var(--tcz-ease);
	}

	.roster-row:hover {
		--person-lift: 1;
		background: rgba(238, 243, 255, 0.05);
	}

	.roster-row[aria-pressed='true'] {
		--person-lift: 1;
		background: rgba(238, 243, 255, 0.08);
		box-shadow: inset 0 0 0 1px var(--tcz-edge-bright);
	}

	.roster-row:focus-visible {
		outline: 2px solid var(--tcz-city);
		outline-offset: 2px;
	}

	.roster-text {
		display: grid;
		flex: 1;
		min-width: 0;
	}

	.roster-tag {
		font-size: 1.1rem;
		font-weight: 800;
		line-height: 1.2;
	}

	.roster-standing {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 0.85rem;
		color: var(--tcz-text-soft);
	}

	/* State as a light: lit in their colour when placed, sodium at the House, a hollow ring when not placed. */
	.roster-light {
		flex: none;
		width: 7px;
		height: 7px;
		border-radius: 50%;
	}

	.roster-light--placed {
		background: var(--person);
	}

	.roster-light--house {
		background: var(--tcz-sodium);
	}

	.roster-light--unplaced {
		border: 1px solid var(--tcz-slate-bright);
	}

	.roster-invited {
		font-size: 0.8rem;
		font-weight: 700;
		color: var(--tcz-text-faint);
	}

	.roster-empty {
		margin: 8px 0 0;
		color: var(--tcz-text-soft);
	}
</style>
