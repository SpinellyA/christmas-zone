<!--
	A small state marker: a light and a word. The light says the state at a glance.
	- now: a lit sodium light (what's happening right now)
	- live: a sodium light that flickers, with the word in sodium
	- next: a hollow city-white ring (up next, not lit yet)
	- done: a dim, switched-off light
	- breaking: a solid city-white plate with black type (Breaking news only)
	- tbc: a dashed ring (not confirmed yet)
	- default: a soft LED light
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		children: Snippet;
		tone?: 'default' | 'now' | 'next' | 'live' | 'done' | 'breaking' | 'tbc';
		title?: string;
	}

	let { children, tone = 'default', title }: Props = $props();
</script>

<span class="badge badge--{tone}" {title}>
	{#if tone !== 'breaking'}<span class="badge-light" aria-hidden="true"></span>{/if}
	{@render children()}
</span>

<style>
	.badge {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		font-family: var(--tcz-font-body);
		font-size: 0.82rem;
		font-weight: 700;
		line-height: 1.4;
		white-space: nowrap;
		color: var(--tcz-text-soft);
	}

	.badge-light {
		width: 7px;
		height: 7px;
		flex: none;
		border-radius: 50%;
		background: var(--tcz-led);
	}

	.badge--now,
	.badge--live {
		color: var(--tcz-sodium);
	}

	.badge--now .badge-light,
	.badge--live .badge-light {
		background: var(--tcz-sodium);
	}

	.badge--next {
		color: var(--tcz-text);
	}

	.badge--next .badge-light {
		background: none;
		border: 1px solid var(--tcz-city);
	}

	.badge--done {
		color: var(--tcz-text-faint);
	}

	.badge--done .badge-light {
		background: var(--tcz-light-off);
	}

	.badge--tbc .badge-light {
		background: none;
		border: 1px dashed var(--tcz-text-soft);
	}

	.badge--breaking {
		padding: 3px 8px 1px;
		border-radius: var(--tcz-radius-small);
		background: var(--tcz-city);
		color: var(--tcz-sky);
	}

	@media (prefers-reduced-motion: no-preference) {
		.badge--live .badge-light {
			animation: live-flicker 2.8s steps(1, end) infinite;
		}
	}

	@keyframes live-flicker {
		0%,
		100% {
			opacity: 1;
		}
		70% {
			opacity: 1;
		}
		74% {
			opacity: 0.3;
		}
		78% {
			opacity: 1;
		}
		84% {
			opacity: 0.5;
		}
		88% {
			opacity: 1;
		}
	}
</style>
