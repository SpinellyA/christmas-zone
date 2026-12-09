<!--
	The last word on the landing page: a big line, the way in (or a link to share), and the city one more time
	along the bottom edge, with the footer under it. Visitors get the way in; guests get a link to share.
-->
<script lang="ts">
	import { liveClock, toasts } from '#lib/app/appState.svelte.ts';
	import Button from '#lib/components/Button.svelte';
	import CityLights from '#lib/features/city-lights/CityLights.svelte';
	import { ALL_CITY_CREDITS } from '#lib/features/city-3d/cityAttribution.ts';
	import GuestListButton from '#lib/features/join/GuestListButton.svelte';
	import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
	import { partyPhaseAt } from '#lib/features/party/partyPhase.ts';
	import { copyText } from '#lib/shared/browser/copyText.ts';
	import { closingLineFor } from './closingLine.ts';

	interface Props {
		party: PartyDetails;
		lit: number;
		isSignedIn: boolean;
	}

	let { party, lit, isSignedIn }: Props = $props();

	const headline = $derived(closingLineFor(partyPhaseAt(liveClock.now, party), party.startsAt));

	/** Copies the landing page's address: the one page that's safe to post anywhere. */
	async function copyPartyLink() {
		const copied = await copyText(`${location.origin}/`);
		if (copied) {
			toasts.show('Link copied. It opens this page, not your Secret Santa.', 'success');
		} else {
			toasts.show("Couldn't copy. Copy the address from your browser bar instead.", 'warning');
		}
	}
</script>

<section class="closing" aria-labelledby="closing-title">
	<div class="landing-wrap closing-inner">
		<h2 id="closing-title" class="closing-title">{headline}</h2>
		<div class="closing-actions">
			{#if isSignedIn}
				<Button size="large" startIcon="link" onclick={copyPartyLink}>Copy the party link</Button>
			{:else}
				<GuestListButton />
			{/if}
		</div>
	</div>

	<div class="closing-city">
		<CityLights seed="busay-closing" count={260} {lit} />
	</div>

	<footer class="landing-wrap closing-footer">
		<span>{party.name}</span>
		<span>Made for the {party.shortName} crew, up in Busay.</span>
		<p class="closing-credits">
			<span>The city:</span>
			{#each ALL_CITY_CREDITS as credit, index (index)}
				<span class="closing-credit">
					{#each credit as link, linkIndex (linkIndex)}
						{#if link.href}<a href={link.href} target="_blank" rel="noopener">{link.text}</a>{:else}{link.text}{/if}{' '}
					{/each}
				</span>
			{/each}
		</p>
	</footer>
</section>

<style>
	.closing {
		padding-top: var(--tcz-chapter);
		border-top: 1px solid var(--tcz-edge);
	}

	.closing-title {
		margin: 0;
		max-width: 11ch;
		font-size: clamp(3rem, 12vw, 8rem);
		font-weight: 800;
		line-height: 0.9;
		letter-spacing: -0.04em;
	}

	.closing-actions {
		margin-top: clamp(28px, 5vw, 44px);
	}

	.closing-city {
		position: relative;
		height: clamp(140px, 18vw, 240px);
		margin-top: clamp(56px, 9vw, 112px);
	}

	.closing-city > :global(.city) {
		position: absolute;
		inset: 0;
	}

	.closing-footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 8px 24px;
		padding-top: 20px;
		padding-bottom: 32px;
		font-size: 0.8rem;
		color: var(--tcz-text-faint);
	}

	/* Who made the city: the photo, the map data, the tiles and the terrain (their licences ask for it). */
	.closing-credits {
		display: flex;
		flex-wrap: wrap;
		gap: 2px 14px;
		flex-basis: 100%;
		margin: 4px 0 0;
		font-size: 0.72rem;
		line-height: 1.5;
	}

	.closing-credits a {
		color: inherit;
		text-decoration-color: var(--tcz-slate);
		text-underline-offset: 2px;
	}

	.closing-credits a:hover {
		color: var(--tcz-text-soft);
	}
</style>
