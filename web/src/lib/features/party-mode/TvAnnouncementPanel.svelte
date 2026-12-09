<!-- TV panel: the latest announcement, with who posted it. -->
<script lang="ts">
	import Badge from '#lib/components/Badge.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import type { Announcement } from '#lib/features/announcements/announcement.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import type { Instant } from '#lib/shared/time/partyTime.ts';
	import { describeRelative } from '#lib/shared/time/relativeTime.ts';

	interface Props {
		announcement: Announcement | null;
		author: Participant | null;
		now: Instant;
	}

	let { announcement, author, now }: Props = $props();
</script>

{#if !announcement}
	<h2 class="tv-headline">No news yet.</h2>
	<p class="tv-sub">Announcements from the crew show up here.</p>
{:else}
	<h2 class="tv-headline tv-news-title">{announcement.title}</h2>
	<p class="tv-sub">{announcement.body}</p>
	<!-- The tag and when it went up follow the news, never sit above it as a label. -->
	<p class="tv-badge-row tv-news-meta">
		<Badge tone={announcement.tag === 'Breaking' ? 'breaking' : 'default'}>
			{announcement.tag}
		</Badge>
		<span class="tv-meta">{describeRelative(announcement.postedAt, now)}</span>
	</p>
	{#if author}
		<p class="tv-author">
			<PersonAvatar person={author} size="1.8em" />
			{author.tag}
		</p>
	{/if}
{/if}

<style>
	.tv-news-title {
		font-size: 3.6em;
		max-width: 18ch;
	}

	.tv-news-meta {
		margin: 1em 0 0;
	}

	.tv-author {
		display: flex;
		align-items: center;
		gap: 0.6em;
		margin: 1em 0 0;
		font-size: 1.2em;
		font-weight: 800;
	}
</style>
