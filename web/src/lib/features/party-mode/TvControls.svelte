<!--
	Corner controls for whoever sets up the TV: fullscreen, a fake announcement, and leave.
	They fade out after a few seconds without the mouse moving, and come back on movement or keyboard focus.
	They stay a fixed, mouse-friendly size; they're for the person at the laptop, not the room.
-->
<script lang="ts">
	import { announcementSimulator, areDemoToolsEnabled } from '#lib/app/services.ts';
	import IconButton from '#lib/components/IconButton.svelte';

	interface Props {
		visible: boolean;
	}

	let { visible }: Props = $props();

	async function toggleFullscreen() {
		try {
			if (document.fullscreenElement) {
				await document.exitFullscreen();
			} else {
				await document.documentElement.requestFullscreen();
			}
		} catch {
			// Some browsers (and iframes) refuse fullscreen; the TV still works windowed.
		}
	}
</script>

<div
	class="tv-controls"
	class:tv-controls--visible={visible}
	role="toolbar"
	aria-label="TV controls"
>
	<IconButton icon="fullscreen" label="Toggle fullscreen" onclick={toggleFullscreen} />
	<!-- Mock data only: with the API the news is real, and only the Host posts it (from Admin). -->
	{#if areDemoToolsEnabled}
		<IconButton
			icon="megaphone"
			label="Simulate new announcement"
			onclick={() => announcementSimulator.simulate()}
		/>
	{/if}
	<IconButton icon="close" label="Leave Party Mode" href="/" />
</div>

<style>
	.tv-controls {
		position: fixed;
		top: 16px;
		right: 16px;
		z-index: 30;
		display: flex;
		gap: 2px;
		padding: 4px;
		border: 1px solid var(--tcz-edge);
		border-radius: var(--tcz-radius-pill);
		background: var(--tcz-sky);
		font-size: 16px;
		opacity: 0;
		transition: opacity 0.4s ease;
	}

	.tv-controls--visible,
	.tv-controls:focus-within {
		opacity: 1;
	}
</style>
