<!--
	The moment after the right code: their light switches on. Their photo (or the default PFP) strikes, stutters and holds in
	sodium (it's theirs now), one hairline beacon ring goes out like the TCZ House's, and the city below fills in a
	little more (the page passes a brighter `lit` to the frame and puts their named light in it).
	With reduced motion it's simply on.
-->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import { dayAndDate, time } from '#lib/shared/time/partyTime.ts';

	interface Props {
		person: Participant;
		party: PartyDetails;
		/** True when they'd joined before and just signed back in. */
		wasAlreadyIn: boolean;
	}

	let { person, party, wasAlreadyIn }: Props = $props();

	function focusTitle(title: HTMLElement) {
		title.focus();
	}
</script>

<div class="officially-in" role="status">
	<span class="officially-in-light">
		<span class="officially-in-beacon" aria-hidden="true"></span>
		<PersonAvatar {person} size="clamp(104px, 30vw, 136px)" lit />
	</span>
	<h1 class="join-title officially-in-title" tabindex="-1" {@attach focusTitle}>
		{#if wasAlreadyIn}
			Welcome back, {person.tag}.
		{:else}
			You're officially in, {person.tag}.
		{/if}
	</h1>
	<p class="officially-in-line">
		Your light's on above Busay. See you {dayAndDate(party.startsAt)} at
		<span class="data">{time(party.startsAt)}</span>.
	</p>
	<div class="officially-in-actions">
		<Button href="/" size="large" endIcon="arrow-right">Into the party</Button>
		<a href="/participants" class="link-row">See who else is in</a>
	</div>
</div>

<style>
	.officially-in {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 18px;
		padding-top: clamp(24px, 6vw, 48px);
	}

	.officially-in-light {
		position: relative;
		display: inline-flex;
		margin-bottom: 6px;
	}

	/* One hairline ring goes out from the light and fades, like the house's beacon at 7 PM. */
	.officially-in-beacon {
		position: absolute;
		inset: 0;
		border: 1px solid var(--tcz-sodium);
		border-radius: 50%;
		opacity: 0;
		pointer-events: none;
	}

	.officially-in-line {
		margin: 0;
		max-width: 38ch;
		font-size: clamp(1.05rem, 3vw, 1.25rem);
		line-height: 1.55;
		color: var(--tcz-text-soft);
		text-wrap: balance;
	}

	.officially-in-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 14px 24px;
		margin-top: 8px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.officially-in-light :global(.person-avatar) {
			animation: switch-on 1.1s steps(1, end) both;
		}

		.officially-in-beacon {
			animation: beacon 3.2s 0.9s var(--tcz-ease) both;
		}

		.officially-in-title,
		.officially-in-line,
		.officially-in-actions {
			animation: settle 0.3s 0.8s var(--tcz-ease) both;
		}
	}

	/* Strike, stutter, steady: how every light in the city switches on. */
	@keyframes switch-on {
		0% {
			opacity: 0.15;
		}
		18% {
			opacity: 1;
		}
		30% {
			opacity: 0.35;
		}
		46% {
			opacity: 0.9;
		}
		58% {
			opacity: 0.55;
		}
		72%,
		100% {
			opacity: 1;
		}
	}

	@keyframes beacon {
		0% {
			opacity: 0.9;
			transform: scale(1);
		}
		100% {
			opacity: 0;
			transform: scale(2.4);
		}
	}

	@keyframes settle {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
	}
</style>
