<!--
	The sheet behind the phone's "More" tab: every page that isn't one of the four main tabs, grouped like the desktop menu.
	A native <dialog> opened as a modal, so focus stays inside, Escape closes it and the page behind can't be tabbed to.
-->
<script lang="ts">
	import { viewerSession } from '#lib/app/appState.svelte.ts';
	import Icon from '#lib/components/icons/Icon.svelte';
	import { moreSectionsFor } from './navItems.ts';

	interface Props {
		open: boolean;
	}

	let { open = $bindable() }: Props = $props();
	let dialog: HTMLDialogElement;

	const sections = $derived(moreSectionsFor(viewerSession.isHost));

	$effect(() => {
		if (open && !dialog.open) {
			dialog.showModal();
		} else if (!open && dialog.open) {
			dialog.close();
		}
	});

	/** A tap on the dimmed backdrop (outside the sheet) closes it. */
	function closeOnBackdrop(event: MouseEvent) {
		if (event.target === dialog) {
			open = false;
		}
	}
</script>

<dialog
	bind:this={dialog}
	class="more-sheet"
	aria-labelledby="more-title"
	onclose={() => (open = false)}
	onclick={closeOnBackdrop}
>
	<div class="more-inner">
		<div class="more-handle" aria-hidden="true"></div>
		<div class="more-head">
			<h2 id="more-title" class="more-title">More</h2>
			<button type="button" class="more-close" onclick={() => (open = false)}>
				<Icon name="close" size={20} label="Close" />
			</button>
		</div>
		{#each sections as group (group.section)}
			<section class="more-group">
				<h3 class="more-group-title">{group.title}</h3>
				<ul class="more-list">
					{#each group.items as item (item.href)}
						<li>
							<a href={item.href} class="more-link" onclick={() => (open = false)}>
								<Icon name={item.icon} size={20} />
								<span>{item.title}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
</dialog>

<style>
	.more-sheet {
		width: 100%;
		max-width: 100%;
		max-height: 85dvh;
		margin: auto 0 0;
		padding: 0;
		border: 0;
		border-top: 1px solid var(--tcz-slate-bright);
		border-radius: 0;
		background: var(--tcz-sky);
		color: var(--tcz-text);
	}

	.more-sheet[open] {
		animation: sheet-up 0.3s var(--tcz-ease);
	}

	.more-sheet::backdrop {
		background: rgba(0, 0, 0, 0.72);
	}

	@keyframes sheet-up {
		from {
			transform: translateY(32px);
			opacity: 0;
		}
	}

	.more-inner {
		padding: 14px 16px calc(24px + env(safe-area-inset-bottom));
	}

	.more-handle {
		width: 36px;
		height: 1px;
		margin: 0 auto 10px;
		background: var(--tcz-slate-bright);
	}

	.more-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.more-title {
		margin: 0;
		font-size: 1.6rem;
		font-weight: 800;
	}

	.more-close {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: var(--tcz-radius-control);
		background: none;
		color: var(--tcz-text-soft);
		cursor: pointer;
	}

	.more-group {
		margin-top: 18px;
	}

	.more-group-title {
		margin: 0 0 4px;
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--tcz-text-faint);
	}

	.more-list {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.more-list > li + li {
		border-top: 1px solid var(--tcz-edge);
	}

	.more-link {
		display: flex;
		align-items: center;
		gap: 14px;
		min-height: 48px;
		color: var(--tcz-text);
		font-weight: 600;
		text-decoration: none;
	}

	.more-link :global(.icon) {
		color: var(--tcz-text-soft);
	}
</style>
