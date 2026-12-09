<!--
	The site's buttons, cut like the plates on a road sign: square-shouldered, bold, short labels.
	Renders a link when given `href`, otherwise a real <button>.
	- primary: a solid city-white plate with black type. The one main action in a section.
	- outlined: a city-white hairline frame, for the secondary action beside a primary one.
	- text: an underlined word (Sign out).
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import Icon from './icons/Icon.svelte';
	import type { IconName } from './icons/iconRegistry.ts';

	interface Props {
		children: Snippet;
		href?: string;
		variant?: 'primary' | 'outlined' | 'text';
		size?: 'small' | 'medium' | 'large';
		type?: HTMLButtonAttributes['type'];
		disabled?: boolean;
		startIcon?: IconName;
		endIcon?: IconName;
		/** For links that leave the site (Maps). */
		external?: boolean;
		onclick?: (event: MouseEvent) => void;
		class?: string;
	}

	let {
		children,
		href,
		variant = 'primary',
		size = 'medium',
		type = 'button',
		disabled = false,
		startIcon,
		endIcon,
		external = false,
		onclick,
		class: className = ''
	}: Props = $props();

	const classes = $derived(`button button--${variant} button--${size} ${className}`);
	const iconSize = $derived(size === 'small' ? 16 : 18);
</script>

{#snippet content()}
	{#if startIcon}<Icon name={startIcon} size={iconSize} />{/if}
	<span>{@render children()}</span>
	{#if endIcon}<span class="button-end"><Icon name={endIcon} size={iconSize} /></span>{/if}
{/snippet}

{#if href}
	<a
		{href}
		class={classes}
		target={external ? '_blank' : undefined}
		rel={external ? 'noopener noreferrer' : undefined}
		{onclick}
	>
		{@render content()}
	</a>
{:else}
	<button {type} class={classes} {disabled} {onclick}>
		{@render content()}
	</button>
{/if}

<style>
	.button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		min-height: 44px;
		padding: 0 18px;
		border: 1px solid transparent;
		border-radius: var(--tcz-radius-control);
		font-family: var(--tcz-font-body);
		font-size: 0.95rem;
		font-weight: 700;
		line-height: 1;
		white-space: nowrap;
		text-decoration: none;
		cursor: pointer;
		transition:
			background-color 0.2s var(--tcz-ease),
			border-color 0.2s var(--tcz-ease),
			color 0.2s var(--tcz-ease);
	}

	/* Overpass sits a little high in its box; this centres the caps optically. */
	.button > span:not(.button-end) {
		padding-top: 0.12em;
	}

	.button:active:not(:disabled) {
		transform: translateY(1px);
	}

	.button--small {
		min-height: 36px;
		padding: 0 12px;
		font-size: 0.85rem;
	}

	.button--large {
		min-height: 54px;
		padding: 0 24px;
		font-size: 1.05rem;
	}

	.button--primary {
		background: var(--tcz-city);
		color: var(--tcz-sky);
	}

	.button--primary:hover {
		background: #ffffff;
	}

	.button--outlined {
		border-color: var(--tcz-city);
		background: transparent;
		color: var(--tcz-text);
	}

	.button--outlined:hover {
		background: var(--tcz-city);
		color: var(--tcz-sky);
	}

	.button--text {
		padding-inline: 4px;
		background: transparent;
		color: var(--tcz-text);
		text-decoration: underline;
		text-decoration-color: var(--tcz-slate-bright);
		text-underline-offset: 6px;
	}

	.button--text:hover {
		text-decoration-color: var(--tcz-city);
	}

	.button:disabled {
		cursor: not-allowed;
		background: transparent;
		border-color: var(--tcz-slate);
		color: var(--tcz-text-faint);
	}

	.button-end {
		display: inline-flex;
		transition: transform 0.3s var(--tcz-ease);
	}

	.button:hover:not(:disabled) .button-end {
		transform: translateX(3px);
	}
</style>
