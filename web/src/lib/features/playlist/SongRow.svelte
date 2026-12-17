<!--
	One requested song: a heart with the vote count (sodium when it's your heart), the title and who asked (their photo and tag).
	Played songs step back with a switched-off light. The Host can mark a song as played.
-->
<script lang="ts">
	import Badge from '#lib/components/Badge.svelte';
	import Button from '#lib/components/Button.svelte';
	import HeartVote from '#lib/components/HeartVote.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import { votesFor, type SongRequest } from './songRequest.ts';

	interface Props {
		request: SongRequest;
		/** Who asked for it; unknown if they've since left the list. */
		requestedBy: Participant | undefined;
		hasVoted: boolean;
		canMarkPlayed: boolean;
		onToggleVote: () => void;
		onMarkPlayed: () => void;
	}

	let { request, requestedBy, hasVoted, canMarkPlayed, onToggleVote, onMarkPlayed }: Props =
		$props();

	const votes = $derived(votesFor(request));
</script>

<li class="song" class:song--played={request.isPlayed}>
	<HeartVote label={request.title} {votes} isMine={hasVoted} disabled={request.isPlayed} onclick={onToggleVote} />
	<span class="song-text">
		<span class="row-title">{request.title}</span>
		<span class="row-meta">
			{request.artist} · asked by
			<span class="song-asker">
				{#if requestedBy}<PersonAvatar person={requestedBy} size="20px" />{/if}
				{requestedBy?.tag ?? request.requestedBySlug}
			</span>
		</span>
	</span>
	{#if request.isPlayed}
		<Badge tone="done">Played</Badge>
	{:else if canMarkPlayed}
		<Button variant="text" size="small" onclick={onMarkPlayed}>Mark played</Button>
	{/if}
</li>

<style>
	.song {
		display: flex;
		align-items: center;
		gap: 18px;
		padding: 16px 0;
	}

	.song:first-child {
		padding-top: 0;
	}

	.song--played .song-text,
	.song--played :global(.vote) {
		opacity: 0.5;
	}

	.song-asker {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		vertical-align: middle;
	}

	.song-text {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}
</style>
