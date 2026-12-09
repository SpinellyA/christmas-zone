<!--
	One requested song: a heart with the vote count (sodium when it's your heart), the title and who asked (their photo and tag).
	Played songs step back with a switched-off light. The Host can mark a song as played.
-->
<script lang="ts">
	import Badge from '#lib/components/Badge.svelte';
	import Button from '#lib/components/Button.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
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
	<button
		type="button"
		class="song-vote"
		class:song-vote--mine={hasVoted}
		aria-pressed={hasVoted}
		aria-label="Vote for {request.title}, {votes} {votes === 1 ? 'vote' : 'votes'}"
		disabled={request.isPlayed}
		onclick={onToggleVote}
	>
		<Icon name="heart" size={20} />
		<span class="song-votes data">{votes}</span>
	</button>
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
	.song--played .song-vote {
		opacity: 0.5;
	}

	/* The vote: a heart and the count, stacked. Your own hearts are sodium and filled, because they're yours. */
	.song-vote {
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: center;
		gap: 3px;
		min-width: 48px;
		min-height: 48px;
		padding: 4px;
		border: 0;
		border-radius: var(--tcz-radius-small);
		background: transparent;
		color: var(--tcz-text-soft);
		cursor: pointer;
		transition:
			color 0.2s,
			transform 0.2s var(--tcz-ease);
	}

	.song-vote:hover:not(:disabled) {
		color: var(--tcz-text);
	}

	.song-vote:active:not(:disabled) {
		transform: scale(0.92);
	}

	.song-vote:disabled {
		cursor: default;
	}

	.song-votes {
		font-size: 1rem;
		font-weight: 600;
		line-height: 1;
	}

	.song-vote--mine,
	.song-vote--mine:hover:not(:disabled) {
		color: var(--tcz-sodium);
	}

	.song-vote--mine :global(.icon) {
		fill: currentColor;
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
