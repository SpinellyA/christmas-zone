<!--
	Pick people by their faces: each joined friend is their glowing avatar and tag. Built on native radios (`one`) or
	checkboxes (`many`), so arrow keys, focus and screen readers work for free. A chosen person's ring turns
	city-white and their name goes full white; someone who can't be picked here (already on another team) is dimmed
	with the reason under their name. Used for an event's host, team members and a tournament's entrants.
	A custom control because a native <select> can't show faces.
-->
<script lang="ts">
	import type { Participant } from '#lib/features/participants/participant.ts';
	import PersonAvatar from './PersonAvatar.svelte';

	interface Props {
		label: string;
		people: readonly Participant[];
		/** `one`: a single slug ('' for nobody). `many`: a list of slugs. */
		mode: 'one' | 'many';
		value: string | string[];
		/** Why a person can't be picked here, by slug ("On Team Sleet"). */
		unavailable?: ReadonlyMap<string, string>;
		/** For `one`: offer "Nobody" first. */
		noneLabel?: string;
		hideLabel?: boolean;
		error?: string | null;
	}

	let {
		label,
		people,
		mode,
		value = $bindable(),
		unavailable = new Map(),
		noneLabel,
		hideLabel = false,
		error = null
	}: Props = $props();

	const name = $props.id();

	const isChosen = (slug: string) =>
		Array.isArray(value) ? value.includes(slug) : value === slug;

	function toggle(slug: string, checked: boolean) {
		const list = Array.isArray(value) ? value : [];
		value = checked ? [...list, slug] : list.filter((existing) => existing !== slug);
	}
</script>

<fieldset class="people" class:people--error={error} aria-describedby={error ? `${name}-error` : undefined}>
	<legend class="people-label" class:visually-hidden={hideLabel}>{label}</legend>
	<div class="people-options">
		{#if mode === 'one' && noneLabel !== undefined}
			<label class="person-option" class:person-option--chosen={value === ''}>
				<input class="visually-hidden" type="radio" {name} value="" bind:group={value} />
				<span class="person-none" aria-hidden="true"></span>
				<span class="person-tag">{noneLabel}</span>
			</label>
		{/if}
		{#each people as person (person.slug)}
			{@const reason = unavailable.get(person.slug)}
			<label
				class="person-option"
				class:person-option--chosen={isChosen(person.slug)}
				class:person-option--unavailable={reason !== undefined && !isChosen(person.slug)}
			>
				{#if mode === 'one'}
					<input class="visually-hidden" type="radio" {name} value={person.slug} bind:group={value} />
				{:else}
					<input
						class="visually-hidden"
						type="checkbox"
						checked={isChosen(person.slug)}
						disabled={reason !== undefined && !isChosen(person.slug)}
						onchange={(event) => toggle(person.slug, event.currentTarget.checked)}
					/>
				{/if}
				<PersonAvatar {person} size="30px" />
				<span class="person-text">
					<span class="person-tag">{person.tag}</span>
					{#if reason && !isChosen(person.slug)}<span class="person-reason">{reason}</span>{/if}
				</span>
			</label>
		{/each}
	</div>
	{#if error}
		<p id="{name}-error" class="people-error">{error}</p>
	{/if}
</fieldset>

<style>
	.people {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	.people-label {
		margin-bottom: 8px;
		padding: 0;
		font-size: 0.88rem;
		font-weight: 700;
		color: var(--tcz-text-soft);
	}

	.people-options {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: 2px 12px;
	}

	.person-option {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		padding: 4px 8px 4px 4px;
		border-radius: var(--tcz-radius-control);
		color: var(--tcz-text-soft);
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.2s var(--tcz-ease),
			color 0.2s var(--tcz-ease);
		--person-lift: 0;
	}

	.person-option:hover {
		color: var(--tcz-text);
		--person-lift: 1;
	}

	/* Chosen: the name goes full white behind a city-white ring around the light. */
	.person-option--chosen {
		color: var(--tcz-text);
		background: rgba(238, 243, 255, 0.08);
		--person-lift: 1;
	}

	.person-option--chosen :global(.person-avatar) {
		outline: 2px solid var(--tcz-city);
		outline-offset: 3px;
		border-radius: 50%;
	}

	.person-option--unavailable {
		opacity: 0.45;
		cursor: not-allowed;
	}

	.person-option:has(input:focus-visible) {
		outline: 2px solid var(--tcz-city);
		outline-offset: 2px;
	}

	.person-text {
		display: grid;
		min-width: 0;
	}

	.person-tag {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.person-reason {
		font-size: 0.78rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	/* "Nobody": a light that isn't there, the size of a face. */
	.person-none {
		width: 30px;
		height: 30px;
		flex: none;
		border: 1px dashed var(--tcz-slate-bright);
		border-radius: 50%;
	}

	.people-error {
		display: flex;
		align-items: baseline;
		gap: 9px;
		margin: 8px 0 0;
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--tcz-text);
	}

	.people-error::before {
		content: '';
		flex: none;
		width: 7px;
		height: 7px;
		border: 1px solid var(--tcz-city);
		border-radius: 50%;
	}
</style>
