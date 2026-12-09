<!--
	One line of the guest list: their photo (or the default PFP), their tag, and their full name under it.
	Officially-in friends link to their player card; your own row is sodium. Invited people are a light that's off:
	the row is dimmed, says when they were invited, and has no link, since there's no card until they join.
-->
<script lang="ts">
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import { shortDate } from '#lib/shared/time/partyTime.ts';
	import type { Participant } from './participant.ts';

	interface Props {
		person: Participant;
		isViewer: boolean;
	}

	let { person, isViewer }: Props = $props();

	const isInvited = $derived(person.status === 'Invited');
</script>

{#snippet content()}
	<span class="guest-light">
		<PersonAvatar {person} size="var(--guest-avatar)" />
	</span>
	<span class="guest-text">
		<span class="row-title guest-tag">{person.tag}</span>
		<span class="row-meta guest-name">{person.fullName}</span>
	</span>
	{#if isViewer}
		<span class="guest-side">That's you</span>
	{:else if isInvited}
		<span class="guest-side">Not in yet</span>
	{:else if person.joinedAt !== null}
		<span class="guest-side guest-side--quiet">In since <span class="data">{shortDate(person.joinedAt)}</span></span>
	{/if}
{/snippet}

{#if isInvited}
	<div class="guest-row guest-row--invited">{@render content()}</div>
{:else}
	<a href="/participants/{person.slug}" class="guest-row" class:guest-row--you={isViewer}>
		{@render content()}
	</a>
{/if}

<style>
	.guest-row {
		--guest-avatar: 48px;
		display: grid;
		grid-template-columns: var(--guest-avatar) minmax(0, 1fr) auto;
		column-gap: 16px;
		align-items: center;
		padding: 18px 0;
		color: inherit;
		text-decoration: none;
	}

	.guest-light {
		display: inline-flex;
	}

	.guest-text {
		display: grid;
		gap: 2px;
		min-width: 0;
	}

	.guest-tag,
	.guest-name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.guest-side {
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--tcz-text-soft);
		text-align: right;
		white-space: nowrap;
	}

	.guest-side--quiet {
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.guest-side .data {
		font-size: 0.95em;
	}

	a.guest-row:hover,
	a.guest-row:focus-visible {
		--person-lift: 1;
	}

	a.guest-row:hover .guest-tag {
		text-decoration: underline;
		text-decoration-color: var(--tcz-slate-bright);
		text-underline-offset: 5px;
		text-decoration-thickness: 1px;
	}

	/* Sodium only for you. */
	.guest-row--you .guest-tag,
	.guest-row--you .guest-side {
		color: var(--tcz-sodium);
	}

	/* Invited: on the list, not lit yet. Dimmed, but still readable. */
	.guest-row--invited .guest-tag {
		color: var(--tcz-text-soft);
	}

	.guest-row--invited .guest-name,
	.guest-row--invited .guest-side {
		color: var(--tcz-text-faint);
		font-weight: 600;
	}

	.guest-row--invited .guest-light {
		opacity: 0.7;
	}

	@media (min-width: 640px) {
		.guest-row {
			--guest-avatar: 56px;
			column-gap: 20px;
		}
	}
</style>
