<!--
	The invite form: Tag, Full name, PFP and Glow (their colour, optional: a new invite gets a free palette colour). Used to invite someone new and to edit someone already on the list.
	Each field shows its own problem, from the quick checks here or from the server (a taken tag, a photo it
	can't read), and the form keeps what was typed when the server says no.
-->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import {
		BRIGHTENED_MESSAGE,
		isGlowHex,
		normalizeGlowColor
	} from '#lib/features/participants/glowColor.ts';
	import GlowSwatches from '#lib/features/participants/GlowSwatches.svelte';
	import { FULL_NAME_MAX_LENGTH, TAG_MAX_LENGTH, type InviteForm } from './inviteForm.ts';
	import { checkInviteForm, hasInviteFormErrors, type InviteFormErrors } from './inviteFormErrors.ts';
	import PhotoPicker from './PhotoPicker.svelte';

	interface Props {
		submitLabel: string;
		/** Sends the form; resolves to the server's problems, or null when it worked. */
		onsubmit: (form: InviteForm) => Promise<InviteFormErrors | null>;
		oncancel?: () => void;
		/** Editing: who, and what they have now. */
		slug?: string;
		initialTag?: string;
		initialFullName?: string;
		currentPhotoUrl?: string | null;
		/** Their colour now (editing), or null for a new invite. */
		initialColor?: string | null;
		/** Clear the fields after it worked (for a new invite; an edit closes instead). */
		resetOnSuccess?: boolean;
	}

	let {
		submitLabel,
		onsubmit,
		oncancel,
		slug = 'new-invite',
		initialTag = '',
		initialFullName = '',
		currentPhotoUrl = null,
		initialColor = null,
		resetOnSuccess = false
	}: Props = $props();

	// The form starts from the person as they are now and is then the Host's to change.
	// svelte-ignore state_referenced_locally
	let tag = $state(initialTag);
	// svelte-ignore state_referenced_locally
	let fullName = $state(initialFullName);
	let photo: File | null = $state(null);
	// svelte-ignore state_referenced_locally
	let color: string | null = $state(initialColor);
	let wasBrightened = $state(false);

	/** Shows the colour as it will be saved: a too-dark pick is brightened here, and the form says so. */
	function pickColor(picked: string) {
		if (isGlowHex(picked)) {
			const normalized = normalizeGlowColor(picked);
			color = normalized.color;
			wasBrightened = normalized.wasBrightened;
		}
	}
	let errors: InviteFormErrors = $state({});
	let isSending = $state(false);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (isSending) {
			return;
		}
		const form: InviteForm = { tag, fullName, photo, color };
		const ownErrors = checkInviteForm(form);
		if (hasInviteFormErrors(ownErrors)) {
			errors = ownErrors;
			return;
		}
		isSending = true;
		errors = {};
		try {
			const serverErrors = await onsubmit(form);
			if (serverErrors) {
				errors = serverErrors;
			} else if (resetOnSuccess) {
				tag = '';
				fullName = '';
				photo = null;
				color = null;
				wasBrightened = false;
			}
		} finally {
			isSending = false;
		}
	}
</script>

<form class="invite-form" onsubmit={submit} novalidate>
	<div class="invite-form-names">
		<TextField
			label="Tag"
			bind:value={tag}
			required
			autocapitalize="off"
			maxlength={TAG_MAX_LENGTH + 10}
			hint="Their gamer tag. It's how they sign in, and the name the site shows first."
			error={errors.tag}
			disabled={isSending}
		/>
		<TextField
			label="Full name"
			bind:value={fullName}
			required
			autocapitalize="words"
			maxlength={FULL_NAME_MAX_LENGTH + 10}
			error={errors.fullName}
			disabled={isSending}
		/>
	</div>
	<PhotoPicker
		bind:file={photo}
		{currentPhotoUrl}
		previewSlug={slug}
		previewTag={tag.trim()}
		previewColor={color}
		error={errors.photo}
		disabled={isSending}
	/>
	<div class="invite-form-glow">
		<GlowSwatches
			name="glow-{slug}"
			legend="Glow (optional)"
			value={color}
			onpick={pickColor}
			onpreview={pickColor}
			disabled={isSending}
		/>
		{#if errors.color}
			<FormProblem message={errors.color} />
		{:else if wasBrightened}
			<p class="invite-form-hint" aria-live="polite">{BRIGHTENED_MESSAGE}</p>
		{/if}
	</div>
	{#if errors.general}
		<FormProblem message={errors.general} />
	{/if}
	<div class="invite-form-actions">
		<Button type="submit" disabled={isSending}>{isSending ? 'Saving…' : submitLabel}</Button>
		{#if oncancel}
			<Button variant="text" onclick={oncancel} disabled={isSending}>Cancel</Button>
		{/if}
	</div>
</form>

<style>
	.invite-form {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}

	.invite-form-names {
		display: grid;
		gap: 16px;
	}

	.invite-form-glow {
		display: grid;
		gap: 6px;
	}

	.invite-form-hint {
		margin: 0;
		font-size: 0.85rem;
		color: var(--tcz-text-faint);
	}

	.invite-form-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
	}
</style>
