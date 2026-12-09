<!--
	A "Breaking" announcement takes over the whole TV for a few seconds. The room goes black, then the news
	switches on like a sign: the headline strikes first, then the message, between two hairlines. The takeover
	itself says it's breaking news, so there's no label above the headline.
-->
<script lang="ts">
	import type { Announcement } from '#lib/features/announcements/announcement.ts';

	interface Props {
		announcement: Announcement;
	}

	let { announcement }: Props = $props();
</script>

<div class="takeover" role="alert">
	<div class="takeover-content">
		<h2 class="takeover-title">
			<span class="visually-hidden">Breaking: </span>{announcement.title}
		</h2>
		<p class="takeover-body">{announcement.body}</p>
	</div>
</div>

<style>
	.takeover {
		position: fixed;
		inset: 0;
		z-index: 20;
		display: grid;
		place-items: center;
		padding: 4em;
		background: var(--tcz-sky);
		animation: room-dark 0.25s steps(1, end) both;
	}

	@keyframes room-dark {
		0% {
			opacity: 0;
		}
		50% {
			opacity: 1;
		}
	}

	/* The words hang between two hairlines that run the width of the wall. */
	.takeover-content {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.8em;
		width: min(100%, 34em);
		padding: 1.6em 0;
		border-block: 1px solid var(--tcz-slate-bright);
	}

	.takeover-title {
		margin: 0;
		max-width: 14ch;
		font-size: 5em;
		font-weight: 800;
		line-height: 0.95;
		letter-spacing: -0.035em;
		text-wrap: balance;
	}

	.takeover-body {
		margin: 0;
		max-width: 36ch;
		font-size: 1.5em;
		line-height: 1.4;
		color: var(--tcz-text-soft);
	}

	/* Switching on: the headline strikes and stutters, then the message. */
	@media (prefers-reduced-motion: no-preference) {
		.takeover-title {
			animation: strike 0.9s steps(1, end) 0.2s both;
		}

		.takeover-body {
			animation: strike 0.9s steps(1, end) 0.8s both;
		}
	}

	@keyframes strike {
		0% {
			opacity: 0;
		}
		16% {
			opacity: 1;
		}
		28% {
			opacity: 0.25;
		}
		44% {
			opacity: 1;
		}
	}

	@media (max-width: 900px) {
		.takeover {
			padding: 24px;
		}

		.takeover-title {
			font-size: 2.8em;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.takeover {
			animation: none;
		}
	}
</style>
