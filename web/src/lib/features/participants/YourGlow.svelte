<!--
	"Your glow", on your own player card: your avatar glowing in your colour, its name, and "Change". Open, it shows
	the sixteen quick picks and a custom picker. A pick shows at once and saves; a colour too dark to glow on black
	is brightened, and the note under the picker says so. If saving fails, your colour goes back and the note says why.
-->
<script lang="ts">
	import { glowColorService } from '#lib/app/services.ts';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import GlowSwatches from './GlowSwatches.svelte';
	import { GlowPicker } from './glowPicker.svelte.ts';
	import type { Participant } from './participant.ts';

	interface Props {
		/** You (the viewer), as the guest list has you now. */
		person: Participant;
		/** Start open (for tests and screenshots). */
		initiallyOpen?: boolean;
	}

	let { person, initiallyOpen = false }: Props = $props();

	// The picker starts from your saved colour, then follows the guest list when it reads again.
	// svelte-ignore state_referenced_locally
	const picker = new GlowPicker(person.slug, person.color, glowColorService);
	let isOpen = $state(false);

	$effect(() => picker.syncSaved(person.color));

	const preview = $derived({ ...person, color: picker.shown });
	const panelId = $derived(`your-glow-${person.slug}`);
</script>

<section class="your-glow" aria-labelledby="{panelId}-title">
	<div class="your-glow-head">
		<PersonAvatar person={preview} size="56px" lit />
		<div class="your-glow-text">
			<h2 class="your-glow-title" id="{panelId}-title">Your glow</h2>
			<p class="your-glow-lede">The colour your light shines on the guest list and in the city.</p>
		</div>
		<button
			type="button"
			class="your-glow-toggle"
			aria-expanded={isOpen}
			aria-controls={panelId}
			onclick={() => (isOpen = !isOpen)}
		>
			{isOpen ? 'Done' : 'Change'}
		</button>
	</div>

	<div class="your-glow-panel" id={panelId} hidden={!isOpen}>
		<GlowSwatches
			name="your-glow"
			legend="Pick a colour"
			value={picker.shown}
			onpick={(color) => picker.choose(color)}
			onpreview={(color) => picker.preview(color)}
		/>
		<div class="your-glow-status" aria-live="polite">
			{#if picker.note && picker.isProblem}
				<FormProblem message={picker.note} />
			{:else if picker.note}
				<p class="your-glow-note">
					<span class="your-glow-note-light" aria-hidden="true"></span>{picker.note}
				</p>
			{:else if picker.isSaving}
				<p class="your-glow-note your-glow-note--quiet">Saving…</p>
			{/if}
		</div>
	</div>
</section>

<style>
	.your-glow {
		display: grid;
		gap: 18px;
		padding: 20px 0;
		border-block: 1px solid var(--tcz-edge);
	}

	.your-glow-head {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 16px;
	}

	.your-glow-text {
		min-width: 0;
	}

	.your-glow-title {
		margin: 0;
		font-size: clamp(1.25rem, 3.8vw, 1.6rem);
		font-weight: 700;
		line-height: 1.15;
		letter-spacing: -0.01em;
	}

	.your-glow-lede {
		margin: 4px 0 0;
		font-size: 0.9rem;
		color: var(--tcz-text-soft);
		text-wrap: pretty;
	}

	/* A text button, like Sign out: an underlined word. */
	.your-glow-toggle {
		min-height: 44px;
		padding: 0 4px;
		border: 0;
		background: transparent;
		color: var(--tcz-text);
		font: inherit;
		font-size: 0.95rem;
		font-weight: 700;
		text-decoration: underline;
		text-decoration-color: var(--tcz-slate-bright);
		text-underline-offset: 6px;
		text-decoration-thickness: 1px;
		cursor: pointer;
		transition: text-decoration-color 0.2s var(--tcz-ease);
	}

	.your-glow-toggle:hover {
		text-decoration-color: var(--tcz-city);
	}

	.your-glow-toggle:focus-visible {
		outline: 2px solid var(--tcz-city);
		outline-offset: 3px;
	}

	.your-glow-panel {
		display: grid;
		gap: 12px;
	}

	.your-glow-panel[hidden] {
		display: none;
	}

	.your-glow-status {
		min-height: 1.5em;
	}

	.your-glow-note {
		display: flex;
		align-items: baseline;
		gap: 10px;
		margin: 0;
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--tcz-text-soft);
	}

	.your-glow-note--quiet {
		color: var(--tcz-text-faint);
	}

	/* A small lit light: the colour switched on, a bit brighter. */
	.your-glow-note-light {
		width: 7px;
		height: 7px;
		flex: none;
		border-radius: 50%;
		background: var(--tcz-city);
		transform: translateY(-1px);
	}
</style>
