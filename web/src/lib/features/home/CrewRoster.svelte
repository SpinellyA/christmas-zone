<!--
	The crew as names: the accessible half of the city. Each name flies the city in to that friend's light and opens
	their card (which links on to their player card); pointing at or focusing a name reports it through
	`onhighlight`, so their light in the city lifts and gets its label. People who live at the TCZ House fly to the
	House. People who are invited but not in yet follow in one dim line: their towers are still scaffolding.
-->
<script lang="ts">
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import { placeLineOf } from '#lib/features/city-3d/focusCard.ts';
	import { splitGuestList } from '#lib/features/participants/guestListSplit.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';

	interface Props {
		people: readonly Participant[];
		viewerSlug: string | null;
		highlighted: string | null;
		onhighlight: (slug: string | null) => void;
		/** A name was picked: fly to their light. The element gets focus back when their card closes. */
		onopen: (slug: string, from: HTMLElement) => void;
	}

	let { people, viewerSlug, highlighted, onhighlight, onopen }: Props = $props();

	const guests = $derived(splitGuestList(people));
</script>

<div id="the-crew" class="landing-wrap roster">
	<h2 id="crew-title" class="landing-title">The crew</h2>
	<p class="landing-lede">
		One night. A house full of friends. Zero chill. Everyone who's in is a light in the city; pick a
		name to fly over to theirs.
	</p>

	<ul class="crew-list">
		{#each guests.joined as person (person.slug)}
			{@const isViewer = person.slug === viewerSlug}
			<li data-arrival-part="crew-row">
				<button
					type="button"
					class="crew-member"
					class:crew-member--on={highlighted === person.slug}
					class:crew-member--you={isViewer}
					aria-label="{person.tag}, {isViewer ? `${person.fullName} (you)` : person.fullName}, {placeLineOf(person)}: show in the city"
					onclick={(event) => onopen(person.slug, event.currentTarget)}
					onpointerenter={() => onhighlight(person.slug)}
					onpointerleave={() => onhighlight(null)}
					onfocus={() => onhighlight(person.slug)}
					onblur={() => onhighlight(null)}
				>
					<PersonAvatar {person} size="40px" />
					<span class="crew-text" data-arrival-part="crew-text">
						<span class="crew-name">{person.tag}</span>
						<span class="crew-full-name">{isViewer ? `${person.fullName} (you)` : person.fullName}</span>
					</span>
				</button>
			</li>
		{/each}
	</ul>

	{#if guests.invited.length > 0}
		<div class="crew-invited">
			<p class="crew-invited-title">Invited, towers still scaffolding</p>
			<ul class="crew-invited-list">
				{#each guests.invited as person (person.slug)}
					<li>
						<button
							type="button"
							class="crew-invited-person"
							aria-label="{person.tag}, invited: show in the city"
							onclick={(event) => onopen(person.slug, event.currentTarget)}
							onpointerenter={() => onhighlight(person.slug)}
							onpointerleave={() => onhighlight(null)}
							onfocus={() => onhighlight(person.slug)}
							onblur={() => onhighlight(null)}
						>
							<PersonAvatar {person} size="28px" />
							<span>{person.tag}</span>
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>

<style>
	.roster {
		padding-top: clamp(40px, 6vw, 72px);
		padding-bottom: clamp(48px, 8vw, 96px);
		scroll-margin-top: calc(var(--tcz-top-bar) + var(--tcz-city-stage));
	}

	/* The roll call: two columns on phones, three on tablets, four on desktop, hairlines between rows. */
	.crew-list {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: 20px;
		margin: clamp(28px, 4vw, 44px) 0 0;
		padding: 0;
		list-style: none;
	}

	@media (min-width: 700px) {
		.crew-list {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			column-gap: 32px;
		}
	}

	@media (min-width: 1100px) {
		.crew-list {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}

	.crew-list > li {
		border-top: 1px solid var(--tcz-edge);
	}

	/* Focusing a name scrolls it clear of the pinned city above, so you see the name and its tower together. */
	.crew-member {
		scroll-margin-top: calc(var(--tcz-top-bar) + var(--tcz-city-stage) + 16px);
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		min-height: 72px;
		padding: 12px 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.crew-member:focus-visible,
	.crew-invited-person:focus-visible {
		outline: 2px solid var(--tcz-city);
		outline-offset: 3px;
	}

	.crew-text {
		display: grid;
		min-width: 0;
	}

	.crew-name {
		font-size: clamp(1.15rem, 3.4vw, 1.4rem);
		font-weight: 800;
		line-height: 1.1;
		letter-spacing: -0.01em;
	}

	.crew-name,
	.crew-full-name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.crew-full-name {
		margin-top: 3px;
		font-size: 0.85rem;
		line-height: 1.35;
		color: var(--tcz-text-soft);
	}

	.crew-member:hover,
	.crew-member--on {
		--person-lift: 1;
	}

	.crew-member--you .crew-name,
	.crew-member--you .crew-full-name {
		color: var(--tcz-sodium);
	}

	/* The invited: one quiet row under the crew, dimmed like lights that haven't switched on. */
	.crew-invited {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 20px;
		margin-top: 8px;
		padding-top: 16px;
		border-top: 1px dashed var(--tcz-edge);
	}

	.crew-invited-title {
		margin: 0;
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.crew-invited-list {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 18px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.crew-invited-person {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		font-size: 0.95rem;
		font-weight: 700;
		color: var(--tcz-text-faint);
		cursor: pointer;
		transition: color 0.2s var(--tcz-ease);
	}

	.crew-invited-person:hover {
		color: var(--tcz-text-soft);
	}

	.crew-invited-person :global(.person-avatar) {
		opacity: 0.7;
	}
</style>
