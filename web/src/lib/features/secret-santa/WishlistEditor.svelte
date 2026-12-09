<!--
	Your own wishlist: add, edit and remove wishes (saved by the API, or kept in memory on the mock data).
	Once the names are drawn it turns read-only (the draw locks wishlists); the API refuses changes then too.
-->
<script lang="ts">
	import { toasts } from '#lib/app/appState.svelte.ts';
	import { wishlistService } from '#lib/app/services.ts';
	import Button from '#lib/components/Button.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import Icon from '#lib/components/icons/Icon.svelte';
	import TextField from '#lib/components/TextField.svelte';
	import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
	import { draftOf, emptyWishlistDraft, wishlistItemFrom } from './wishlistDraft.ts';
	import type { WishlistItem } from './wishlistItem.ts';
	import WishlistView from './WishlistView.svelte';

	interface Props {
		participantSlug: string;
		isLocked: boolean;
	}

	let { participantSlug, isLocked }: Props = $props();

	let items: readonly WishlistItem[] = $state([]);
	let editingId: string | null = $state(null);
	let title = $state('');
	let note = $state('');
	let priceHint = $state('');

	const canSave = $derived(title.trim().length > 0);

	async function load() {
		items = await wishlistService.get(participantSlug);
	}

	$effect(() => {
		void participantSlug;
		load();
	});

	function fillForm(draft = emptyWishlistDraft) {
		title = draft.title;
		note = draft.note;
		priceHint = draft.priceHint;
	}

	function startEditing(item: WishlistItem) {
		editingId = item.id;
		fillForm(draftOf(item));
	}

	function clearForm() {
		editingId = null;
		fillForm();
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		const item = wishlistItemFrom({ title, note, priceHint }, editingId ?? undefined);
		if (!item) {
			return;
		}
		try {
			if (editingId) {
				await wishlistService.update(participantSlug, item);
				toasts.show('Saved changes.', 'success');
			} else {
				await wishlistService.add(participantSlug, item);
				toasts.show(`Added “${item.title}” to your wishlist.`, 'success');
			}
		} catch (error) {
			toasts.show(problemMessageOf(error), 'warning');
			return; // keep the form filled in
		}
		clearForm();
		await load();
	}

	async function remove(item: WishlistItem) {
		try {
			await wishlistService.remove(participantSlug, item.id);
		} catch (error) {
			toasts.show(problemMessageOf(error), 'warning');
			return;
		}
		toasts.show(`Removed “${item.title}”.`);
		if (editingId === item.id) {
			clearForm();
		}
		await load();
	}
</script>

{#if isLocked}
	<p class="wish-locked">
		<Icon name="lock" size={16} /> Wishlists are locked. No more edits; happy shopping.
	</p>
	<WishlistView
		{items}
		emptyText="You didn't add anything before the draw. Your Santa will improvise."
	/>
{:else}
	{#if items.length === 0}
		<p class="empty-line my-wishes-gap">Nothing here yet. Give your Santa a clue.</p>
	{:else}
		<ul class="hairline-list my-wishes-gap">
			{#each items as item (item.id)}
				<li class="my-wish" class:my-wish--editing={item.id === editingId}>
					<span class="my-wish-text">
						<span class="row-title">{item.title}</span>
						{#if item.note}<span class="nickname my-wish-note">“{item.note}”</span>{/if}
					</span>
					{#if item.priceHint}<span class="my-wish-price data">{item.priceHint}</span>{/if}
					<span class="my-wish-actions">
						<IconButton
							icon="pencil"
							label="Edit {item.title}"
							onclick={() => startEditing(item)}
						/>
						<IconButton icon="trash" label="Remove {item.title}" onclick={() => remove(item)} />
					</span>
				</li>
			{/each}
		</ul>
	{/if}

	<form class="wish-form" onsubmit={save}>
		<h3 class="wish-form-title">{editingId ? 'Edit this one' : 'Add something'}</h3>
		<TextField label="What would you like?" bind:value={title} required maxlength={80} />
		<div class="wish-form-row">
			<TextField
				label="Note"
				bind:value={note}
				placeholder="The thicker the better"
				maxlength={120}
			/>
			<TextField label="Price hint" bind:value={priceHint} placeholder="~₱300" maxlength={20} />
		</div>
		<div class="wish-form-actions">
			<Button type="submit" disabled={!canSave}>
				{editingId ? 'Save changes' : 'Add to wishlist'}
			</Button>
			{#if editingId}
				<Button variant="text" onclick={clearForm}>Cancel</Button>
			{/if}
		</div>
	</form>
{/if}

<style>
	.wish-locked {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0 0 24px;
		color: var(--tcz-text-soft);
	}

	.my-wishes-gap {
		margin-bottom: 40px;
	}

	.my-wish {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 14px 0;
	}

	.my-wish:first-child {
		padding-top: 0;
	}

	/* The wish being edited is marked in sodium: it's yours and it's open. */
	.my-wish--editing .row-title {
		color: var(--tcz-sodium);
	}

	.my-wish-text {
		flex: 1;
		min-width: 0;
	}

	.my-wish-note {
		display: block;
		margin-top: 4px;
	}

	.my-wish-price {
		flex: none;
		font-size: 0.92rem;
		color: var(--tcz-text-soft);
	}

	/* Phones: the edit buttons need the room, so the price tucks under the title. */
	@media (max-width: 559px) {
		.my-wish {
			flex-wrap: wrap;
			row-gap: 2px;
		}

		.my-wish-text {
			flex-basis: calc(100% - 100px);
		}

		.my-wish-price {
			order: 3;
			width: 100%;
		}
	}

	.my-wish-actions {
		display: flex;
		flex: none;
		margin-right: -10px;
	}

	/* The form sits on the page under a hairline and a small title, never inside a box. */
	.wish-form {
		display: grid;
		gap: 16px;
		padding-top: 24px;
		border-top: 1px solid var(--tcz-edge);
	}

	.wish-form-title {
		margin: 0;
		font-size: 1.15rem;
		font-weight: 800;
		letter-spacing: -0.01em;
	}

	.wish-form-row {
		display: grid;
		gap: 16px;
	}

	@media (min-width: 600px) {
		.wish-form-row {
			grid-template-columns: 2fr 1fr;
		}
	}

	.wish-form-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
</style>
