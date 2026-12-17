<!--
	What's new about swaps, above your card: friends asking to swap matches with you, and a line once you've swapped,
	so nobody keeps shopping for the person they used to have. Shows nothing when there's nothing.
-->
<script lang="ts">
	import { santaSwapService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import type { SantaSwaps } from './santaSwaps.ts';

	interface Props {
		swaps: SantaSwaps;
		viewerSlug: string;
		tagOf: (slug: string) => string;
	}

	let { swaps, viewerSlug, tagOf }: Props = $props();

	let isBusy = $state(false);
	let problem: string | null = $state(null);

	async function answer(send: () => Promise<void>) {
		isBusy = true;
		problem = null;
		try {
			await send();
		} catch (error) {
			problem = problemMessageOf(error);
		} finally {
			isBusy = false;
		}
	}
</script>

{#if swaps.swappedWithSlug || swaps.incoming.length > 0 || problem}
	<div class="swap-news" aria-live="polite">
		{#if swaps.swappedWithSlug}
			<p class="swap-done">You swapped matches with {tagOf(swaps.swappedWithSlug)}. Your card has a new name on it.</p>
		{/if}
		{#each swaps.incoming as request (request.id)}
			{@const sender = tagOf(request.senderSlug)}
			<div class="swap-request">
				<div>
					<p class="swap-title">{sender} wants to swap matches with you.</p>
					<p class="swap-detail">
						{#if request.canAccept}
							You'd take over {sender}'s match, and they'd take over yours. You find out who once you accept.
						{:else}
							This one can't work: someone would end up with themselves, or two people with each other.
							{sender} won't be told why.
						{/if}
					</p>
				</div>
				<div class="swap-actions">
					{#if request.canAccept}
						<Button disabled={isBusy} onclick={() => answer(() => santaSwapService.accept(viewerSlug, request.id))}>
							Swap
						</Button>
					{/if}
					<Button
						variant="outlined"
						disabled={isBusy}
						onclick={() => answer(() => santaSwapService.decline(viewerSlug, request.id))}
					>
						No thanks
					</Button>
				</div>
			</div>
		{/each}
		{#if problem}<FormProblem message={problem} />{/if}
	</div>
{/if}

<style>
	.swap-news {
		display: grid;
		gap: 16px;
		margin-top: 28px;
	}

	.swap-done,
	.swap-title {
		margin: 0;
		font-size: 1.15rem;
		font-weight: 700;
	}

	.swap-done {
		color: var(--tcz-sodium);
	}

	.swap-request {
		display: flex;
		flex-wrap: wrap;
		gap: 16px 32px;
		align-items: center;
		justify-content: space-between;
		padding-block: 18px;
		border-block: 1px solid var(--tcz-edge);
	}

	.swap-detail {
		margin: 4px 0 0;
		max-width: 56ch;
		color: var(--tcz-text-soft);
	}

	.swap-actions {
		display: flex;
		gap: 12px;
	}
</style>
