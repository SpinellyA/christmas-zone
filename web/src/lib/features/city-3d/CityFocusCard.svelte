<!--
	The card that comes in with a fly-in: who that light is. On a desktop it settles in at the right of the city; on a
	phone it's a sheet along the bottom of the screen. It's a non-modal dialog: focus moves to it when it opens, it's
	named by its title, Esc or the close button closes it, and the page around it stays usable.
	- A friend: their big glowing avatar, tag, full name, "around Banilad" (blurred, never exact), points and rank,
	  and their player card.
	- The TCZ House: its line, and everyone who lives there, each a way to their player card.
-->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import type { FocusCard, FocusCardPerson } from './focusCard.ts';

	interface Props {
		card: FocusCard;
		/** Signed in on a phone: the sheet clears the tab bar. */
		clearsTabBar: boolean;
		onclose: () => void;
	}

	let { card, clearsTabBar, onclose }: Props = $props();

	const titleId = $props.id();
	let panel: HTMLElement | undefined = $state();

	// Focus comes to the card whenever it opens or changes person, so a keyboard or screen reader is taken to it.
	$effect(() => {
		void card;
		panel?.focus({ preventScroll: true });
	});

	function splitStanding(standing: string): { number: string; rest: string }[] {
		// "12 points · 3rd": the measurements in Mono, the words in Overpass.
		return standing.split(' · ').map((part) => {
			const match = /^(\d+)(.*)$/.exec(part);
			return match ? { number: match[1], rest: match[2] } : { number: '', rest: part };
		});
	}
</script>

{#snippet standingLine(person: FocusCardPerson)}
	{#if person.standing}
		<p class="focus-standing">
			{#each splitStanding(person.standing) as part, index (index)}
				{#if index > 0}<span class="focus-dot" aria-hidden="true"></span>{/if}
				<span>{#if part.number}<span class="data">{part.number}</span>{/if}{part.rest}</span>
			{/each}
		</p>
	{/if}
{/snippet}

<div
	class="focus-card"
	class:focus-card--tab-bar={clearsTabBar}
	class:focus-card--house={card.kind === 'house'}
	role="dialog"
	aria-modal="false"
	aria-labelledby={titleId}
	tabindex="-1"
	bind:this={panel}
>
	<div class="focus-close">
		<IconButton icon="close" label="Close and fly back" onclick={onclose} />
	</div>

	{#if card.kind === 'person'}
		{@const person = card.person}
		<div class="focus-face">
			<PersonAvatar {person} size="var(--focus-avatar)" lit={card.isIn} />
		</div>
		<h2 id={titleId} class="focus-title" class:focus-title--yours={card.isYours}>{person.tag}</h2>
		<p class="focus-name">{card.isYours ? `${person.fullName} (you)` : person.fullName}</p>
		<p class="focus-place" style:--person={person.color}>
			<span class="focus-light" aria-hidden="true"></span>
			{#if card.isIn}Lives {card.placeLine}{:else}Invited, not in yet · {card.placeLine}{/if}
		</p>
		{@render standingLine(card)}
		{#if card.href}
			<div class="focus-action">
				<Button href={card.href} variant="outlined" endIcon="arrow-right">Open player card</Button>
			</div>
		{:else}
			<p class="focus-note">Their tower is still scaffolding. The light switches on when they're in.</p>
		{/if}
	{:else}
		<span class="focus-house-light" aria-hidden="true"></span>
		<h2 id={titleId} class="focus-title">The TCZ House</h2>
		<p class="focus-house-detail">{card.detail}</p>
		{#if card.residents.length > 0}
			<p class="focus-caption">Lives here</p>
			<ul class="focus-residents">
				{#each card.residents as resident (resident.person.slug)}
					<li>
						{#if resident.href}
							<a class="focus-resident" href={resident.href}>
								<PersonAvatar person={resident.person} size="44px" />
								<span class="focus-resident-text">
									<span class="focus-resident-tag" class:focus-title--yours={resident.isYours}>{resident.person.tag}</span>
									<span class="focus-resident-name">
										{resident.isYours ? `${resident.person.fullName} (you)` : resident.person.fullName}
									</span>
								</span>
								<span class="focus-resident-go" aria-hidden="true">Player card</span>
							</a>
						{:else}
							<span class="focus-resident">
								<PersonAvatar person={resident.person} size="44px" />
								<span class="focus-resident-text">
									<span class="focus-resident-tag">{resident.person.tag}</span>
									<span class="focus-resident-name">Invited, not in yet</span>
								</span>
							</span>
						{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<p class="focus-note">Nobody lives here yet. On the night, it's everyone's.</p>
		{/if}
	{/if}
</div>

<style>
	/* A patch of night sky with a hairline frame: it floats over the city, so it's framed (Flat Sky Rule). */
	.focus-card {
		--focus-avatar: 84px;
		position: absolute;
		z-index: 4;
		top: 16px;
		right: 16px;
		/* Clear of the map's credit line, which always stays readable. */
		max-height: calc(100% - 48px);
		display: flex;
		flex-direction: column;
		width: min(340px, calc(100% - 32px));
		padding: 20px 22px 22px;
		overflow-y: auto;
		overscroll-behavior: contain;
		border: 1px solid var(--tcz-edge-bright);
		border-radius: var(--tcz-radius);
		background: var(--tcz-sky);
		outline: none;
		scrollbar-width: thin;
		scrollbar-color: var(--tcz-slate) transparent;
	}

	.focus-card:focus-visible {
		outline: 2px solid var(--tcz-city);
		outline-offset: 3px;
	}

	.focus-close {
		position: absolute;
		top: 8px;
		right: 8px;
	}

	.focus-face {
		margin: 2px 0 14px;
	}

	.focus-title {
		margin: 0;
		font-size: clamp(1.9rem, 4vw, 2.4rem);
		font-weight: 800;
		line-height: 1;
		letter-spacing: -0.03em;
		overflow-wrap: anywhere;
	}

	.focus-title--yours {
		color: var(--tcz-sodium);
	}

	.focus-name {
		margin: 8px 0 0;
		color: var(--tcz-text-soft);
	}

	/* Where they are, behind a small light in their colour (a light, not an icon). */
	.focus-place {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 14px 0 0;
		padding-top: 12px;
		border-top: 1px solid var(--tcz-edge);
		font-weight: 700;
	}

	.focus-light {
		flex: none;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--person);
		box-shadow: 0 0 8px 2px color-mix(in srgb, var(--person) 50%, transparent);
	}

	.focus-standing {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 10px;
		margin: 10px 0 0;
		color: var(--tcz-text-soft);
	}

	.focus-standing .data {
		font-family: var(--tcz-font-data);
		font-feature-settings: 'tnum';
		color: var(--tcz-text);
	}

	.focus-dot {
		width: 3px;
		height: 3px;
		border-radius: 50%;
		background: var(--tcz-slate-bright);
	}

	.focus-action {
		padding-top: 18px;
	}

	.focus-note {
		margin: 18px 0 0;
		font-size: 0.92rem;
		line-height: 1.5;
		color: var(--tcz-text-faint);
	}

	/* The House: its sodium light, its line, then who lives there. */
	.focus-house-light {
		width: 13px;
		height: 13px;
		margin: 12px 0 22px 4px;
		border-radius: 50%;
		background: var(--tcz-sodium);
		box-shadow:
			0 0 0 5px color-mix(in srgb, var(--tcz-sodium) 20%, transparent),
			0 0 18px 5px color-mix(in srgb, var(--tcz-sodium) 50%, transparent);
	}

	.focus-house-detail {
		margin: 8px 0 0;
		font-weight: 700;
		color: var(--tcz-sodium);
	}

	.focus-caption {
		margin: 22px 0 4px;
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.focus-residents {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.focus-residents li {
		border-top: 1px solid var(--tcz-edge);
	}

	.focus-resident {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 64px;
		padding: 10px 0;
		color: inherit;
		text-decoration: none;
	}

	a.focus-resident:hover,
	a.focus-resident:focus-visible {
		--person-lift: 1;
	}

	.focus-resident-text {
		display: grid;
		flex: 1;
		min-width: 0;
	}

	.focus-resident-tag {
		font-size: 1.15rem;
		font-weight: 800;
		line-height: 1.15;
	}

	.focus-resident-name {
		font-size: 0.85rem;
		color: var(--tcz-text-soft);
	}

	.focus-resident-go {
		font-size: 0.82rem;
		font-weight: 700;
		color: var(--tcz-text-faint);
		text-decoration: underline;
		text-decoration-color: var(--tcz-edge-bright);
		text-underline-offset: 6px;
		transition: color 0.2s var(--tcz-ease);
	}

	a.focus-resident:hover .focus-resident-go {
		color: var(--tcz-text);
	}

	/* Phones: a sheet along the bottom of the screen, above the tab bar when it's there. */
	@media (max-width: 759px) {
		.focus-card {
			--focus-avatar: 72px;
			position: fixed;
			z-index: 1100;
			top: auto;
			left: 0;
			right: 0;
			bottom: 0;
			width: auto;
			max-height: min(56svh, 460px);
			padding: 18px 18px calc(20px + env(safe-area-inset-bottom));
			border-width: 1px 0 0;
			border-radius: var(--tcz-radius) var(--tcz-radius) 0 0;
		}

		.focus-card--tab-bar {
			bottom: calc(var(--tcz-bottom-bar) + env(safe-area-inset-bottom));
			padding-bottom: 20px;
		}

		.focus-face {
			margin: 0 0 12px;
		}

		.focus-action {
			padding-top: 18px;
		}
	}

	/* It settles in: a short slide from its edge, never a long drift. */
	@media (prefers-reduced-motion: no-preference) {
		.focus-card {
			animation: card-in 0.3s var(--tcz-ease) both;
		}

		@media (max-width: 759px) {
			.focus-card {
				animation-name: sheet-in;
			}
		}
	}

	@keyframes card-in {
		from {
			opacity: 0;
			translate: 24px 0;
		}
	}

	@keyframes sheet-in {
		from {
			opacity: 0;
			translate: 0 32px;
		}
	}
</style>
