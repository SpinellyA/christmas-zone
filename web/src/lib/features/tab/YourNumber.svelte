<!--
	Your number on The Tab, big and plain: who pays whom and how much, then how it's worked out (your share minus what
	you already spent on the table). Agree to it with one tap; if your number moves after you agreed (a seat changed,
	someone tanked), it says so and asks again. Paid is the Host's mark, and it shows here too.
-->
<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import Money from '#lib/components/Money.svelte';
	import type { TabMember } from './tab.ts';
	import { yourNumberOf } from './tabCopy.ts';

	interface Props {
		member: TabMember;
		isHost: boolean;
		onAgree: () => void;
		isBusy: boolean;
	}

	let { member, isHost, onAgree, isBusy }: Props = $props();

	const number = $derived(yourNumberOf(member.net, isHost));
</script>

<section class="your-number your-number--{number.direction}" aria-labelledby="your-number-title">
	<h2 id="your-number-title" class="your-headline">{number.headline}</h2>
	{#if number.amount !== null}
		<p class="your-amount"><Money amount={number.amount} size="huge" /></p>
	{/if}

	<p class="your-sum">
		<span class="sum-part">
			<span class="sum-label">Your share</span>
			<Money amount={member.share} />
		</span>
		<span class="sum-op" aria-hidden="true">−</span>
		<span class="sum-part">
			<span class="sum-label">What you fronted</span>
			<Money amount={member.fronted} />
		</span>
		<span class="sum-op" aria-hidden="true">=</span>
		<span class="sum-part">
			<span class="sum-label">{member.net >= 0 ? 'To the pot' : 'Back to you'}</span>
			<Money amount={Math.abs(member.net)} />
		</span>
	</p>

	<div class="your-status">
		{#if member.status === 'Paid'}
			<p class="status-line"><span class="status-light status-light--on" aria-hidden="true"></span>The Host has marked you paid. All settled.</p>
		{:else if member.status === 'Agreed' && !member.agreementStale}
			<p class="status-line"><span class="status-light status-light--on" aria-hidden="true"></span>You've agreed to this number.</p>
		{:else if member.agreementStale && member.agreedNet !== null}
			<p class="status-line status-line--changed">
				<span class="status-light status-light--ring" aria-hidden="true"></span>
				<span>
					Your number changed since you agreed (you agreed to
					<Money amount={Math.abs(member.agreedNet)} size="small" />
					{member.agreedNet >= 0 ? 'to the pot' : 'back'}). Have a look, then agree again.
				</span>
			</p>
			<div><Button onclick={onAgree} disabled={isBusy}>Agree to the new number</Button></div>
		{:else}
			<p class="status-line"><span class="status-light status-light--ring" aria-hidden="true"></span>Not agreed yet. Check it adds up, then agree.</p>
			<div><Button onclick={onAgree} disabled={isBusy}>Agree to my number</Button></div>
		{/if}
	</div>
</section>

<style>
	.your-number {
		display: grid;
		gap: 14px;
		padding-top: 22px;
		border-top: 1px solid var(--tcz-edge);
	}

	.your-headline {
		margin: 0;
		font-size: clamp(1.4rem, 4.4vw, 2rem);
		font-weight: 800;
		line-height: 1.05;
		letter-spacing: -0.02em;
	}

	.your-amount {
		margin: 0;
	}

	/* The sum, as a line of measurements: share − fronted = net. */
	.your-sum {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 8px 14px;
		margin: 4px 0 0;
	}

	.sum-part {
		display: grid;
		gap: 2px;
	}

	.sum-label {
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.sum-op {
		padding-bottom: 1px;
		font-family: var(--tcz-font-data);
		font-size: 1.05rem;
		color: var(--tcz-text-faint);
	}

	.your-status {
		display: grid;
		gap: 12px;
		margin-top: 8px;
	}

	.status-line {
		display: flex;
		align-items: baseline;
		gap: 10px;
		margin: 0;
		max-width: 52ch;
		font-weight: 600;
		color: var(--tcz-text-soft);
	}

	.status-line--changed {
		color: var(--tcz-text);
	}

	.status-light {
		width: 8px;
		height: 8px;
		flex: none;
		border-radius: 50%;
		transform: translateY(-1px);
	}

	.status-light--on {
		background: var(--tcz-led);
	}

	.status-light--ring {
		border: 1px solid var(--tcz-city);
	}
</style>
