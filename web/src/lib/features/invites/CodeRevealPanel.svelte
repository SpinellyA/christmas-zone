<!--
	The one-time reveal after inviting someone (or giving them a new code or link): the 6-digit code, the full invite
	link, and a ready-to-paste message, each with its own Copy. It's framed like a ticket you hold, because that's
	what it is: the code is shown here once and never again, so it says so plainly.
-->
<script lang="ts">
	import { toasts } from '#lib/app/appState.svelte.ts';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import { copyText } from '#lib/shared/browser/copyText.ts';
	import { revealMessage, type CodeReveal } from './codeReveal.ts';

	interface Props {
		reveal: CodeReveal;
		ondismiss: () => void;
	}

	let { reveal, ondismiss }: Props = $props();

	const message = $derived(revealMessage(reveal));
	const title = $derived(
		reveal.kind === 'new-invite'
			? `${reveal.tag} is invited.`
			: reveal.kind === 'new-code'
				? `${reveal.tag}'s new code`
				: `${reveal.tag}'s new link`
	);

	async function copy(text: string, what: string) {
		if (await copyText(text)) {
			toasts.show(`${what} copied.`, 'success');
		} else {
			toasts.show("Couldn't copy. Select it and copy it by hand.", 'warning');
		}
	}

	function focusOnMount(panel: HTMLElement) {
		panel.focus();
	}
</script>

<section class="reveal" aria-labelledby="reveal-title" tabindex="-1" {@attach focusOnMount}>
	<h3 id="reveal-title" class="reveal-title">{title}</h3>

	{#if reveal.code !== null}
		<div class="reveal-item">
			<span class="reveal-label">Their code</span>
			<div class="reveal-value-row">
				<span class="reveal-code data" aria-label={reveal.code.split('').join(' ')}>
					{reveal.code.slice(0, 3)}<span class="reveal-code-gap"></span>{reveal.code.slice(3)}
				</span>
				<Button variant="outlined" size="small" startIcon="copy" onclick={() => copy(reveal.code ?? '', 'Code')}>
					Copy
				</Button>
			</div>
		</div>
	{/if}

	<div class="reveal-item">
		<span class="reveal-label">{reveal.kind === 'new-link' ? 'Their new link' : 'Their invite link'}</span>
		<div class="reveal-value-row">
			<span class="reveal-link">{reveal.link}</span>
			<Button variant="outlined" size="small" startIcon="link" onclick={() => copy(reveal.link, 'Link')}>
				Copy
			</Button>
		</div>
	</div>

	<div class="reveal-item">
		<span class="reveal-label">Message to send</span>
		<p class="reveal-message">{message}</p>
		<div>
			<Button startIcon="copy" onclick={() => copy(message, 'Message')}>Copy message</Button>
		</div>
	</div>

	<p class="reveal-once">
		<Icon name="lock" size={16} />
		<span>
			{#if reveal.code !== null}
				You won't see this code again. Send it now; if it gets lost, give them a new one.
			{:else}
				Their old link stopped working. Their code is the same as before.
			{/if}
		</span>
	</p>

	<div>
		<Button variant="text" onclick={ondismiss}>Done, I've sent it</Button>
	</div>
</section>

<style>
	.reveal {
		display: flex;
		flex-direction: column;
		gap: 18px;
		padding: 20px 20px 16px;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: var(--tcz-radius);
		background: var(--tcz-sky);
	}

	.reveal:focus-visible {
		outline: 2px solid var(--tcz-city);
		outline-offset: 3px;
	}

	.reveal-title {
		margin: 0;
		font-size: clamp(1.4rem, 4.2vw, 1.75rem);
		font-weight: 800;
		line-height: 1.05;
		letter-spacing: -0.02em;
	}

	.reveal-item {
		display: grid;
		gap: 8px;
		padding-top: 14px;
		border-top: 1px solid var(--tcz-edge);
	}

	.reveal-label {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.reveal-value-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 16px;
	}

	/* The code, big and grouped 3 + 3 like the boxes the friend will type it into. */
	.reveal-code {
		display: inline-flex;
		align-items: baseline;
		font-size: clamp(2rem, 8vw, 2.6rem);
		font-weight: 500;
		line-height: 1;
		letter-spacing: 0.06em;
	}

	.reveal-code-gap {
		width: 0.45em;
	}

	.reveal-link {
		min-width: 0;
		flex: 1 1 16ch;
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.reveal-message {
		margin: 0;
		padding: 12px 14px;
		border-left: 1px solid var(--tcz-slate-bright);
		font-size: 0.95rem;
		line-height: 1.5;
		white-space: pre-line;
		overflow-wrap: anywhere;
		color: var(--tcz-text-soft);
	}

	.reveal-once {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		margin: 0;
		font-size: 0.95rem;
		font-weight: 700;
		line-height: 1.45;
	}

	.reveal-once :global(.icon) {
		flex: none;
		margin-top: 2px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.reveal {
			animation: reveal-settle 0.3s var(--tcz-ease);
		}
	}

	@keyframes reveal-settle {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
</style>
