<!--
	One idea in the pool: its hearts, what it is, the details and who suggested it. Removing asks once more first,
	because everyone's hearts go with it.
-->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import HeartVote from '#lib/components/HeartVote.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import { activityKindLabel, type ActivityIdea } from './activityIdea.ts';

	interface Props {
		idea: ActivityIdea;
		/** Unknown if they've since left the list. */
		suggestedBy: Participant | undefined;
		isHearted: boolean;
		canRemove: boolean;
		onToggleHeart: () => void;
		onRemove: () => void;
	}

	let { idea, suggestedBy, isHearted, canRemove, onToggleHeart, onRemove }: Props = $props();

	let isConfirming = $state(false);
</script>

<li class="idea">
	<HeartVote label={idea.title} votes={idea.voterSlugs.length} isMine={isHearted} onclick={onToggleHeart} />
	<div class="idea-text">
		<span class="row-title">{idea.title}</span>
		{#if idea.details}<p class="idea-details">{idea.details}</p>{/if}
		<span class="row-meta">
			{activityKindLabel(idea.kind)} · from
			<span class="idea-author">
				{#if suggestedBy}<PersonAvatar person={suggestedBy} size="20px" />{/if}
				{suggestedBy?.tag ?? idea.suggestedBySlug}
			</span>
		</span>
	</div>
	{#if isConfirming}
		<div class="idea-confirm">
			<Button variant="outlined" size="small" onclick={onRemove}>Remove</Button>
			<Button variant="text" size="small" onclick={() => (isConfirming = false)}>Keep</Button>
		</div>
	{:else if canRemove}
		<IconButton icon="trash" label="Remove {idea.title}" onclick={() => (isConfirming = true)} />
	{/if}
</li>

<style>
	.idea {
		display: flex;
		align-items: center;
		gap: 18px;
		padding: 16px 0;
	}

	.idea:first-child {
		padding-top: 0;
	}

	.idea-text {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.idea-details {
		margin: 2px 0 4px;
		max-width: 60ch;
		white-space: pre-line;
	}

	.idea-author {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		vertical-align: middle;
	}

	.idea-confirm {
		display: flex;
		flex-wrap: wrap;
		flex: none;
		gap: 4px 12px;
	}

	@media (max-width: 479px) {
		.idea-confirm {
			flex-direction: column;
		}
	}
</style>
