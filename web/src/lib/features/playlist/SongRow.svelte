<!--
	One requested song: a heart with the vote count (sodium when it's your heart), the title and who asked (their photo and tag).
	Played songs step back with a switched-off light. The Host can mark a song as played.
-->
<script lang="ts">
	import Badge from '#lib/components/Badge.svelte';
	import Button from '#lib/components/Button.svelte';
	import HeartVote from '#lib/components/HeartVote.svelte';
	import PostedBy from '#lib/components/PostedBy.svelte';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import type { SongRequest } from './songRequest.ts';

	interface Props {
		request: SongRequest;
		/** Who asked for it; unknown if they're anonymous, or have since left the list. */
		requestedBy: Participant | undefined;
		canMarkPlayed: boolean;
		onToggleVote: () => void;
		onMarkPlayed: () => void;
	}

	let { request, requestedBy, canMarkPlayed, onToggleVote, onMarkPlayed }: Props =
		$props();

</script>

<li class="song" class:song--played={request.isPlayed}>
	<HeartVote label={request.title} votes={request.hearts} isMine={request.isHearted} disabled={request.isPlayed} onclick={onToggleVote} />
	<span class="song-text">
		<span class="row-title">{request.title}</span>
		<span class="row-meta">
			{request.artist} · asked by
			<PostedBy slug={request.requestedBySlug} person={requestedBy} isMine={request.isMine} />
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

	.song-text {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}
</style>
