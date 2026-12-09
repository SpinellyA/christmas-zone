<!--
	One dispatch in the feed: a small line of tag and time, the headline, the message, then who posted it.
	The tag is a light and a word like every other state on the site; "Breaking" is the solid white plate.
-->
<script lang="ts">
	import Badge from '#lib/components/Badge.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import { isoInManila, type Instant } from '#lib/shared/time/partyTime.ts';
	import { describeRelative } from '#lib/shared/time/relativeTime.ts';
	import type { Announcement } from './announcement.ts';

	interface Props {
		announcement: Announcement;
		author: Participant | null;
		now: Instant;
	}

	let { announcement, author, now }: Props = $props();
</script>

<article class="announcement" class:announcement--pinned={announcement.isPinned}>
	<header class="announcement-top">
		{#if announcement.tag === 'Breaking'}
			<Badge tone="breaking">Breaking</Badge>
		{:else}
			<Badge>{announcement.tag}</Badge>
		{/if}
		{#if announcement.isPinned}
			<span class="announcement-pin"><Icon name="pin" size={14} /> Pinned</span>
		{/if}
		<time class="announcement-time data" datetime={isoInManila(announcement.postedAt)}>
			{describeRelative(announcement.postedAt, now)}
		</time>
	</header>
	<h2 class="announcement-title">{announcement.title}</h2>
	<p class="announcement-body">{announcement.body}</p>
	{#if author}
		<footer class="announcement-author">
			<PersonAvatar person={author} size="24px" />
			<span>{author.tag}</span>
		</footer>
	{/if}
</article>

<style>
	.announcement {
		padding: clamp(24px, 4vw, 36px) 0;
	}

	.announcement-top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 16px;
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--tcz-text-faint);
	}

	.announcement-pin {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--tcz-text-soft);
	}

	.announcement-time {
		margin-left: auto;
		font-weight: 400;
	}

	.announcement-title {
		margin: 12px 0 0;
		max-width: 24ch;
		font-size: clamp(1.6rem, 5.4vw, 2.4rem);
		font-weight: 800;
		line-height: 1.05;
		letter-spacing: -0.025em;
	}

	.announcement-body {
		margin: 12px 0 0;
		max-width: 56ch;
		font-size: 1.05rem;
		line-height: 1.6;
		color: var(--tcz-text-soft);
	}

	.announcement-author {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 16px;
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--tcz-text-soft);
	}
</style>
