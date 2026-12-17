<!-- A heart with its count (songs, activity ideas). Sodium and filled when the heart is yours; pressing it again takes it back. -->
<script lang="ts">
	import Icon from './icons/Icon.svelte';

	interface Props {
		/** What's being voted for, for screen readers. */
		label: string;
		votes: number;
		isMine: boolean;
		disabled?: boolean;
		onclick: () => void;
	}

	let { label, votes, isMine, disabled = false, onclick }: Props = $props();
</script>

<button
	type="button"
	class="vote"
	class:vote--mine={isMine}
	aria-pressed={isMine}
	aria-label="Vote for {label}, {votes} {votes === 1 ? 'vote' : 'votes'}"
	{disabled}
	{onclick}
>
	<Icon name="heart" size={20} />
	<span class="vote-count data">{votes}</span>
</button>

<style>
	/* The vote: a heart and the count, stacked. Your own hearts are sodium and filled, because they're yours. */
	.vote {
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

	.vote:hover:not(:disabled) {
		color: var(--tcz-text);
	}

	.vote:active:not(:disabled) {
		transform: scale(0.92);
	}

	.vote:disabled {
		cursor: default;
	}

	.vote-count {
		font-size: 1rem;
		font-weight: 600;
		line-height: 1;
	}

	.vote--mine,
	.vote--mine:hover:not(:disabled) {
		color: var(--tcz-sodium);
	}

	.vote--mine :global(.icon) {
		fill: currentColor;
	}
</style>
