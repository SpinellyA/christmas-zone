<!--
	After the reveal: who gave to whom, as a string of lights on one wire that loops back to the start.
	Reads left to right like a sentence: Andi gave to Pia, who gave to Bea...
-->
<script lang="ts">
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import type { Participant } from '#lib/features/participants/participant.ts';

	interface Props {
		loops: readonly (readonly string[])[];
		people: ReadonlyMap<string, Participant>;
		viewerSlug: string | null;
	}

	let { loops, people, viewerSlug }: Props = $props();

	const nameOf = (slug: string) => people.get(slug)?.tag ?? slug;
</script>

{#if loops.length > 1}
	<p class="ring-count">This year's draw made {loops.length} gift circles.</p>
{/if}

{#each loops as loop, loopIndex (loopIndex)}
	<ol class="ring" aria-label="Gift circle">
		{#each loop as giverSlug, index (giverSlug)}
			{@const giver = people.get(giverSlug)}
			{#if giver}
				<li class="ring-link">
					<a
						href="/participants/{giver.slug}"
						class="ring-person"
						class:is-yours={giver.slug === viewerSlug}
					>
						<PersonAvatar person={giver} size="48px" />
						<span class="ring-name">{giver.tag}</span>
					</a>
					<span class="ring-wire" aria-hidden="true"></span>
					<span class="visually-hidden">gave to {nameOf(loop[(index + 1) % loop.length])}</span>
				</li>
			{/if}
		{/each}
		<li class="ring-back" aria-hidden="true">back to {nameOf(loop[0])}</li>
	</ol>
{/each}

<style>
	.ring-count {
		margin: 0 0 18px;
		color: var(--tcz-text-soft);
	}

	.ring {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 18px 0;
		margin: 0;
		padding: 24px 0 0;
		border-top: 1px solid var(--tcz-edge);
		list-style: none;
	}

	.ring + .ring {
		margin-top: 28px;
	}

	.ring-link {
		display: inline-flex;
		align-items: flex-start;
	}

	/* The wire from one giver to the next, at the height of the lights' centres, ending in a small arrowhead. */
	.ring-wire {
		position: relative;
		width: 22px;
		height: 1px;
		margin-top: 24px;
		background: var(--tcz-slate-bright);
	}

	.ring-wire::after {
		content: '';
		position: absolute;
		right: 0;
		top: -3px;
		width: 6px;
		height: 6px;
		border-top: 1px solid var(--tcz-slate-bright);
		border-right: 1px solid var(--tcz-slate-bright);
		transform: rotate(45deg);
	}

	.ring-person {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		width: 60px;
		color: var(--tcz-text);
		text-decoration: none;
	}

	.ring-name {
		font-size: 0.95rem;
		font-weight: 700;
	}

	.ring-person.is-yours {
		color: var(--tcz-sodium);
	}

	.ring-person:hover .ring-name {
		text-decoration: underline;
	}

	.ring-back {
		align-self: flex-start;
		padding: 16px 0 0 8px;
		font-size: 0.85rem;
		color: var(--tcz-text-faint);
	}
</style>
