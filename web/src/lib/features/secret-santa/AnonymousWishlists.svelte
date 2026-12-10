<!-- The Host's look at every wishlist, with no names on them. -->
<script lang="ts">
	import { wishlistService } from '#lib/app/services.ts';
	import FormProblem from '#lib/components/FormProblem.svelte';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import WishlistView from './WishlistView.svelte';

	const loading = wishlistService.getAllAnonymously();
</script>

{#await loading}
	<p class="empty-line">Loading…</p>
{:then lists}
	{#if lists.length === 0}
		<p class="empty-line">Nobody has written a wishlist yet.</p>
	{:else}
		<div class="wishlists">
			{#each lists as items, index (index)}
				<section class="wishlist" aria-labelledby="wishlist-{index}">
					<h2 id="wishlist-{index}" class="wishlist-title">Somebody's wishlist</h2>
					<WishlistView {items} />
				</section>
			{/each}
		</div>
	{/if}
{:catch error}
	<FormProblem message={problemMessageOf(error)} />
{/await}

<style>
	.wishlists {
		display: grid;
		gap: 48px 64px;
	}

	@media (min-width: 900px) {
		.wishlists {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
		}
	}

	.wishlist {
		min-width: 0;
		padding-top: 20px;
		border-top: 1px solid var(--tcz-edge);
	}

	.wishlist-title {
		margin: 0 0 18px;
		font-size: 1.2rem;
		font-weight: 800;
		letter-spacing: -0.01em;
	}
</style>
