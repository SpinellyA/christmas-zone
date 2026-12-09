<!--
	Shows the short messages from `toasts` at the bottom of the screen, above the phone tab bar.
	A strip of black sky with a slate hairline; a light on the left says what kind of message it is.
-->
<script lang="ts">
	import { toasts } from '#lib/app/appState.svelte.ts';
	import Icon from './icons/Icon.svelte';
</script>

<div class="toasts" role="status" aria-live="polite">
	{#each toasts.items as toast (toast.id)}
		<div class="toast toast--{toast.tone}">
			<span class="toast-light" aria-hidden="true"></span>
			<span class="toast-message">{toast.message}</span>
			<button type="button" class="toast-close" onclick={() => toasts.dismiss(toast.id)}>
				<Icon name="close" size={16} label="Dismiss" />
			</button>
		</div>
	{/each}
</div>

<style>
	.toasts {
		position: fixed;
		left: 50%;
		bottom: calc(var(--tcz-bottom-bar) + 16px + env(safe-area-inset-bottom));
		z-index: 2500;
		display: grid;
		gap: 8px;
		width: min(30rem, calc(100vw - 32px));
		transform: translateX(-50%);
		pointer-events: none;
	}

	@media (min-width: 960px) {
		.toasts {
			bottom: 24px;
		}
	}

	.toast {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 8px 10px 16px;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: var(--tcz-radius);
		background: var(--tcz-sky);
		color: var(--tcz-text);
		font-size: 0.95rem;
		font-weight: 600;
		pointer-events: auto;
		animation: toast-in 0.3s var(--tcz-ease);
	}

	.toast-light {
		width: 7px;
		height: 7px;
		flex: none;
		border-radius: 50%;
		background: var(--tcz-led);
	}

	.toast--warning .toast-light {
		background: var(--tcz-sodium);
	}

	.toast--success .toast-light {
		background: var(--tcz-city);
	}

	.toast-message {
		flex: 1;
		padding-top: 0.1em;
	}

	.toast-close {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		flex: none;
		border: 0;
		border-radius: var(--tcz-radius-small);
		background: none;
		color: var(--tcz-text-soft);
		cursor: pointer;
	}

	.toast-close:hover {
		color: var(--tcz-text);
	}

	@keyframes toast-in {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
</style>
