<!-- TV panel: everyone who's officially in, as their photos (or the default PFP), tag first, full name under it. -->
<script lang="ts">
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import type { Participant } from '#lib/features/participants/participant.ts';

	interface Props {
		people: readonly Participant[];
		tagline: string;
	}

	let { people, tagline }: Props = $props();
</script>

<h2 class="tv-headline tv-wall-title">{tagline}</h2>
<ul class="tv-wall">
	{#each people as person (person.slug)}
		<li class="tv-wall-person">
			<PersonAvatar {person} size="2.8em" />
			<span class="tv-wall-text">
				<span class="tv-wall-name">{person.tag}</span>
				<span class="tv-wall-nick">{person.fullName}</span>
			</span>
		</li>
	{/each}
</ul>

<style>
	.tv-wall-title {
		max-width: none;
		font-size: 3.2em;
	}

	/* A roll call in four columns, with a hairline over each row, like the crew list on the landing page. */
	.tv-wall {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		column-gap: 1.2em;
		margin: 1em 0 0;
		padding: 0;
		list-style: none;
	}

	.tv-wall-person {
		display: flex;
		align-items: center;
		gap: 0.6em;
		min-width: 0;
		padding: 0.55em 0;
		border-top: 1px solid var(--tcz-edge);
	}

	.tv-wall-text {
		display: grid;
		min-width: 0;
	}

	.tv-wall-name {
		font-size: 1.35em;
		font-weight: 800;
		line-height: 1.1;
		letter-spacing: -0.01em;
	}

	.tv-wall-nick {
		overflow: hidden;
		font-size: 0.85em;
		line-height: 1.25;
		white-space: nowrap;
		text-overflow: ellipsis;
		color: var(--tcz-text-soft);
	}

	@media (max-width: 900px) {
		.tv-wall {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
