<!--
	One friend on The Tab: their light, their share, what they fronted, and their net ("Pays ₱1,100", "Gets ₱4,900
	back"), with a Tank mark if they're paying a set amount and their status as a light: pending is a ring, agreed is
	on, paid is on with a check. Plain words, no shaming. The Host gets a Paid toggle on each row.
-->
<script lang="ts">
	import Badge from '#lib/components/Badge.svelte';
	import Button from '#lib/components/Button.svelte';
	import Money from '#lib/components/Money.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import type { TabMember } from './tab.ts';
	import { statusWordFor } from './tabCopy.ts';

	interface Props {
		member: TabMember;
		isYou: boolean;
		/** The Host's view: a Paid toggle. */
		canMarkPaid: boolean;
		onSetPaid: (paid: boolean) => void;
	}

	let { member, isYou, canMarkPaid, onSetPaid }: Props = $props();

	const tone = $derived(
		member.status === 'Paid' ? 'default' : member.status === 'Agreed' && !member.agreementStale ? 'default' : 'next'
	);
</script>

<li class="member" class:member--you={isYou}>
	<a href="/participants/{member.participant.slug}" class="member-who">
		<PersonAvatar person={member.participant} size="36px" />
		<span class="member-name" class:is-yours={isYou}>
			{member.participant.tag}{#if isYou}{' '}<span class="member-you">(you)</span>{/if}
		</span>
	</a>

	<dl class="member-figures">
		<div>
			<dt>Share</dt>
			<dd><Money amount={member.share} size="small" /></dd>
		</div>
		<div>
			<dt>Fronted</dt>
			<dd><Money amount={member.fronted} size="small" /></dd>
		</div>
		<div>
			<dt>{member.net > 0 ? 'Pays' : member.net < 0 ? 'Gets back' : 'Net'}</dt>
			<dd class="member-net"><Money amount={Math.abs(member.net)} size="small" /></dd>
		</div>
	</dl>

	<div class="member-marks">
		{#if member.tankAmount !== null && member.tankActive}
			<span class="tank-mark">Tank</span>
		{/if}
		<Badge {tone}>{statusWordFor(member.status, member.agreementStale)}</Badge>
		{#if canMarkPaid}
			<Button variant="text" size="small" onclick={() => onSetPaid(member.status !== 'Paid')}>
				{member.status === 'Paid' ? 'Mark unpaid' : 'Mark paid'}
			</Button>
		{/if}
	</div>
</li>

<style>
	.member {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 10px;
		padding: 14px 0;
	}

	@media (min-width: 760px) {
		.member {
			grid-template-columns: minmax(150px, 1.2fr) minmax(0, 2fr) 250px;
			align-items: center;
			gap: 20px;
		}
	}

	.member-who {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		min-width: 0;
		font-weight: 700;
		text-decoration: none;
		--person-lift: 0;
	}

	.member-who:hover {
		--person-lift: 1;
	}

	.member-name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.member-you {
		font-weight: 400;
	}

	.member-figures {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px;
		margin: 0;
	}

	.member-figures dt {
		font-size: 0.78rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.member-figures dd {
		margin: 2px 0 0;
	}

	.member-net {
		font-weight: 700;
	}

	.member-marks {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 14px;
	}

	@media (min-width: 760px) {
		.member-marks {
			justify-content: flex-end;
		}
	}

	/* A tank is a plain word plate in outline: they chose to pay more. */
	.tank-mark {
		padding: 2px 7px 0;
		border: 1px solid var(--tcz-slate-bright);
		border-radius: var(--tcz-radius-small);
		font-size: 0.78rem;
		font-weight: 700;
		color: var(--tcz-text-soft);
	}
</style>
