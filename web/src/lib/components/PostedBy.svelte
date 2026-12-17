<!-- Who asked for a song or suggested an idea: their photo and tag, or "anonymous". Your own anonymous ones say so to you only. -->
<script lang="ts">
	import type { Participant } from '#lib/features/participants/participant.ts';
	import PersonAvatar from './PersonAvatar.svelte';

	interface Props {
		/** Null when they chose to stay anonymous. */
		slug: string | null;
		/** Unknown if they're anonymous, or have since left the list. */
		person: Participant | undefined;
		isMine: boolean;
	}

	let { slug, person, isMine }: Props = $props();
</script>

<span class="posted-by">
	{#if slug === null}
		{isMine ? 'you, anonymously' : 'someone anonymous'}
	{:else}
		{#if person}<PersonAvatar {person} size="20px" />{/if}
		{person?.tag ?? slug}
	{/if}
</span>

<style>
	.posted-by {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		vertical-align: middle;
	}
</style>
