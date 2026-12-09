<!--
	One seat at the potluck table: what it is, its price (Mono, with ₱), and whose it is.
	- Claimed: the claimer's light and "Bea is bringing this" (yours in sodium), with Edit for your own.
	- Waived: the price struck through and "Off the tab": the claimer covers it.
	- Open: a light that isn't on yet (a dashed ring), "Opened by Drew", and Claim.
	Claiming and editing open a small form right in the row. Remove (the opener while it's open, or the Host) asks
	first. While the tab is locked, claims and prices can't change: the actions rest and the row says so.
-->
<script lang="ts">
	import Badge from '#lib/components/Badge.svelte';
	import Button from '#lib/components/Button.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import Money from '#lib/components/Money.svelte';
	import PersonAvatar from '#lib/components/PersonAvatar.svelte';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import ClaimForm from './ClaimForm.svelte';
	import { canChangeClaim, canClaim, canRemove, type PotluckViewer } from './potluckRules.ts';
	import type { PotluckSeat } from './potluckSeat.ts';
	import type { SeatClaim } from './potluckService.ts';

	interface Props {
		seat: PotluckSeat;
		people: ReadonlyMap<string, Participant>;
		viewer: PotluckViewer;
		locked: boolean;
		onClaim: (claim: SeatClaim) => Promise<boolean>;
		onUpdate: (claim: SeatClaim) => Promise<boolean>;
		onRelease: () => Promise<boolean>;
		onRemove: () => Promise<void>;
	}

	let { seat, people, viewer, locked, onClaim, onUpdate, onRelease, onRemove }: Props = $props();

	let mode: 'idle' | 'claiming' | 'editing' | 'removing' = $state('idle');

	const claimer = $derived(seat.claimedBySlug ? (people.get(seat.claimedBySlug) ?? null) : null);
	const opener = $derived(seat.openedBySlug ? (people.get(seat.openedBySlug) ?? null) : null);
	const isYours = $derived(seat.claimedBySlug === viewer.slug);

	async function done(action: Promise<boolean>) {
		if (await action) {
			mode = 'idle';
		}
	}
</script>

<li class="seat" class:seat--open={!claimer}>
	<div class="seat-main">
		{#if claimer}
			<PersonAvatar person={claimer} size="40px" />
		{:else}
			<span class="seat-open-mark" aria-hidden="true"><span class="seat-open-light"></span></span>
		{/if}
		<span class="seat-text">
			<span class="row-title seat-label" class:is-yours={isYours}>{seat.label}</span>
			<span class="row-meta seat-meta">
				{#if claimer}
					{isYours ? "You're bringing this" : `${claimer.tag} is bringing this`}
				{:else}
					Open seat{#if opener}{' '}<span class="seat-opener">
							· opened by <PersonAvatar person={opener} size="18px" />
							{opener.slug === viewer.slug ? 'you' : opener.tag}</span
						>{/if}
				{/if}
			</span>
		</span>
		<span class="seat-price">
			<Money amount={seat.price} struck={seat.waived} />
			{#if seat.waived}<Badge tone="done">Off the tab</Badge>{/if}
		</span>
	</div>

	{#if mode === 'claiming'}
		<ClaimForm
			{seat}
			submitLabel="Claim it"
			onSubmit={(claim) => done(onClaim(claim))}
			onCancel={() => (mode = 'idle')}
		/>
	{:else if mode === 'editing'}
		<ClaimForm
			{seat}
			submitLabel="Save"
			onSubmit={(claim) => done(onUpdate(claim))}
			onCancel={() => (mode = 'idle')}
			onRelease={() => done(onRelease())}
		/>
	{:else if mode === 'removing'}
		<div class="seat-confirm" role="group" aria-label="Remove {seat.label}?">
			<p class="seat-question">
				Remove {seat.label} from the table?{claimer ? ` ${isYours ? 'Your' : `${claimer.tag}'s`} claim goes with it.` : ''}
			</p>
			<div class="seat-actions">
				<Button size="small" onclick={() => onRemove().then(() => (mode = 'idle'))}>Remove it</Button>
				<Button variant="text" size="small" onclick={() => (mode = 'idle')}>Keep it</Button>
			</div>
		</div>
	{:else}
		<div class="seat-actions">
			{#if canClaim(seat, locked)}
				<Button variant="outlined" size="small" onclick={() => (mode = 'claiming')}>Claim</Button>
			{:else if canChangeClaim(seat, viewer, locked)}
				<Button variant="text" size="small" onclick={() => (mode = 'editing')}>Edit your claim</Button>
			{/if}
			{#if canRemove(seat, viewer, locked)}
				<IconButton icon="trash" label="Remove {seat.label}" onclick={() => (mode = 'removing')} />
			{/if}
		</div>
	{/if}
</li>

<style>
	.seat {
		display: grid;
		gap: 10px;
		padding: 16px 0;
	}

	.seat-main {
		display: grid;
		grid-template-columns: 40px minmax(0, 1fr) auto;
		align-items: center;
		gap: 14px;
	}

	.seat-text {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.seat-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 6px;
	}

	.seat-opener {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--tcz-text-faint);
	}

	.seat-price {
		display: grid;
		justify-items: end;
		gap: 2px;
		align-self: start;
		padding-top: 4px;
	}

	/* An open seat is a light that isn't on yet: a dark dot inside a dashed ring, the size of a friend's light. */
	.seat-open-mark {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border: 1px dashed var(--tcz-slate-bright);
		border-radius: 50%;
	}

	.seat-open-light {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--tcz-light-off);
	}

	/* Your own seat, in sodium (the row title would otherwise keep it white). */
	.seat-label.is-yours {
		color: var(--tcz-sodium);
	}

	.seat--open .seat-label {
		color: var(--tcz-text-soft);
	}

	/* Actions line up under the words, clear of the light. */
	.seat-actions,
	.seat-confirm,
	.seat > :global(form) {
		margin-left: 54px;
	}

	.seat-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 10px;
	}

	.seat-actions:empty {
		display: none;
	}

	.seat-confirm {
		display: grid;
		gap: 8px;
		padding-top: 10px;
		border-top: 1px dashed var(--tcz-slate-bright);
	}

	.seat-question {
		margin: 0;
		font-weight: 700;
	}
</style>
