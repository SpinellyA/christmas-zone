<!--
	The PFP field: a preview of exactly how they'll look on the site (their photo in the ring, or the standard default
	PFP if there's none), a "Choose a photo" plate that opens the phone's picker, and the photo's problem, if any.
	The file is checked here first (JPEG, PNG or WebP, up to 8 MB); the server checks again and crops it square.
-->
<script lang="ts">
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import { glowColorOrFallback } from '#lib/features/participants/glowColor.ts';
	import Icon from '#lib/components/icons/Icon.svelte';
	import { PHOTO_ACCEPT, photoFileProblem } from './photoFile.ts';

	interface Props {
		/** The picked file; null keeps the current photo (or none). */
		file: File | null;
		/** The photo they already have, when editing. */
		currentPhotoUrl?: string | null;
		/** Who the preview stands for. */
		previewSlug: string;
		previewTag: string;
		/** The colour the preview glows (null: no colour picked yet, so a neutral ring). */
		previewColor?: string | null;
		/** A problem from the server, shown like our own. */
		error?: string | null;
		disabled?: boolean;
	}

	let {
		file = $bindable(),
		currentPhotoUrl = null,
		previewSlug,
		previewTag,
		previewColor = null,
		error = null,
		disabled = false
	}: Props = $props();

	const inputId = $props.id();
	let ownProblem: string | null = $state(null);
	let previewUrl: string | null = $state(null);

	const shownProblem = $derived(ownProblem ?? error);

	// A preview of the picked file, released again when it changes or the form goes away.
	$effect(() => {
		if (!file) {
			previewUrl = null;
			return;
		}
		const url = URL.createObjectURL(file);
		previewUrl = url;
		return () => URL.revokeObjectURL(url);
	});

	function onPick(event: Event & { currentTarget: HTMLInputElement }) {
		const picked = event.currentTarget.files?.[0] ?? null;
		event.currentTarget.value = ''; // so picking the same file again still counts
		if (!picked) {
			return;
		}
		ownProblem = photoFileProblem(picked);
		file = ownProblem === null ? picked : null;
	}

	function clearPick() {
		file = null;
		ownProblem = null;
	}
</script>

<div class="photo" class:photo--error={shownProblem}>
	<span class="photo-label" id="{inputId}-label">Photo <span class="photo-optional">(optional)</span></span>
	<div class="photo-row">
		<PersonAvatar
			person={{
				tag: previewTag || 'New guest',
				photoUrl: previewUrl ?? currentPhotoUrl,
				status: 'Joined',
				color: glowColorOrFallback(previewColor)
			}}
			size="84px"
		/>
		<div class="photo-actions">
			<label class="photo-pick" class:photo-pick--disabled={disabled}>
				<input
					id={inputId}
					class="photo-input"
					type="file"
					accept={PHOTO_ACCEPT}
					{disabled}
					aria-labelledby="{inputId}-label {inputId}-action"
					aria-describedby="{inputId}-hint{shownProblem ? ` ${inputId}-error` : ''}"
					onchange={onPick}
				/>
				<Icon name="images" size={16} />
				<span id="{inputId}-action">
					{file || currentPhotoUrl ? 'Change photo' : 'Choose a photo'}
				</span>
			</label>
			{#if file}
				<button type="button" class="photo-clear" onclick={clearPick} {disabled}>
					{currentPhotoUrl ? 'Keep the current one' : 'No photo'}
				</button>
			{/if}
		</div>
	</div>
	<p id="{inputId}-hint" class="photo-hint">
		JPEG, PNG or WebP, up to 8 MB. It's cropped to a square from the middle.
	</p>
	{#if shownProblem}
		<p id="{inputId}-error" class="photo-error">{shownProblem}</p>
	{/if}
</div>

<style>
	.photo {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.photo-label {
		font-size: 0.88rem;
		font-weight: 700;
		color: var(--tcz-text-soft);
	}

	.photo-optional {
		font-weight: 400;
		color: var(--tcz-text-faint);
	}

	.photo-row {
		display: flex;
		align-items: center;
		gap: 18px;
	}

	.photo-actions {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
	}

	/* The picker looks like the outlined plate button; the real file input sits inside it, invisible. */
	.photo-pick {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 40px;
		padding: 0 14px;
		border: 1px solid var(--tcz-city);
		border-radius: var(--tcz-radius-control);
		font-size: 0.9rem;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.2s var(--tcz-ease),
			color 0.2s var(--tcz-ease);
	}

	.photo-pick > span {
		padding-top: 0.12em;
	}

	.photo-pick:hover {
		background: var(--tcz-city);
		color: var(--tcz-sky);
	}

	.photo-pick:focus-within {
		outline: 2px solid var(--tcz-city);
		outline-offset: 3px;
	}

	.photo-pick--disabled {
		border-color: var(--tcz-slate);
		color: var(--tcz-text-faint);
		cursor: not-allowed;
	}

	.photo-input {
		position: absolute;
		inset: 0;
		width: 100%;
		opacity: 0;
		cursor: inherit;
	}

	.photo-clear {
		padding: 4px 2px;
		border: 0;
		background: none;
		color: var(--tcz-text-soft);
		font: inherit;
		font-size: 0.85rem;
		font-weight: 600;
		text-decoration: underline;
		text-decoration-color: var(--tcz-slate-bright);
		text-underline-offset: 5px;
		cursor: pointer;
	}

	.photo-clear:hover {
		color: var(--tcz-text);
	}

	.photo-hint {
		margin: 0;
		font-size: 0.85rem;
		color: var(--tcz-text-faint);
	}

	.photo-error {
		display: flex;
		align-items: baseline;
		gap: 9px;
		margin: 0;
		font-size: 0.9rem;
		font-weight: 600;
		line-height: 1.4;
	}

	.photo-error::before {
		content: '';
		flex: none;
		width: 7px;
		height: 7px;
		border: 1px solid var(--tcz-city);
		border-radius: 50%;
		transform: translateY(-1px);
	}
</style>
