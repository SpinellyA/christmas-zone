<!-- A read-only wishlist: one line per wish, the note in italics, the price hint off to the side in measured figures. -->
<script lang="ts">
	import type { WishlistItem } from './wishlistItem.ts';

	interface Props {
		items: readonly WishlistItem[];
		emptyText?: string;
	}

	let { items, emptyText = 'Nothing on this wishlist yet.' }: Props = $props();
</script>

{#if items.length === 0}
	<p class="empty-line">{emptyText}</p>
{:else}
	<ul class="hairline-list">
		{#each items as item (item.id)}
			<li class="wish">
				<span class="wish-text">
					<span class="row-title">{item.title}</span>
					{#if item.note}<span class="nickname wish-note">“{item.note}”</span>{/if}
				</span>
				{#if item.priceHint}<span class="wish-price data">{item.priceHint}</span>{/if}
			</li>
		{/each}
	</ul>
{/if}

<style>
	.wish {
		display: flex;
		align-items: baseline;
		gap: 16px;
		padding: 18px 0;
	}

	.wish:first-child {
		padding-top: 0;
	}

	.wish-text {
		flex: 1;
		min-width: 0;
	}

	.wish-note {
		display: block;
		margin-top: 4px;
		font-size: 1rem;
	}

	.wish-price {
		flex: none;
		font-size: 0.92rem;
		color: var(--tcz-text-soft);
	}
</style>
