<!--
	The gallery waits for the night: an empty contact sheet, numbered frames drawn as dashed hairlines
	(dashed means "still to come"), until Faye's photos arrive.
-->
<script lang="ts">
	import PageHeader from '#lib/components/PageHeader.svelte';

	const FRAME_COUNT = 9;

	const frameNumber = (index: number) => String(index + 1).padStart(2, '0');
</script>

<svelte:head>
	<title>Gallery · TheChristmasZone</title>
</svelte:head>

<div class="tcz-page">
	<PageHeader signpost="Faye's film" title="Gallery">Photos land here after the party.</PageHeader>

	<p class="empty-line gallery-wait">
		The film's still in the camera. Check back the morning after.
	</p>

	<ul class="contact-sheet" aria-label="Empty photo frames">
		{#each { length: FRAME_COUNT }, index (index)}
			<li class="frame frame--{index % 3}">
				<span class="frame-number data" aria-hidden="true">TCZ {frameNumber(index)}</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	.gallery-wait {
		margin-bottom: clamp(36px, 6vw, 56px);
	}

	/* A contact sheet: frames of mixed shapes, drawn as faint dashed outlines rather than boxes. */
	.contact-sheet {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		grid-auto-flow: dense;
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	@media (min-width: 720px) {
		.contact-sheet {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 16px;
		}
	}

	.frame {
		position: relative;
		aspect-ratio: 4 / 3;
		border: 1px dashed var(--tcz-slate);
		border-radius: var(--tcz-radius-small);
	}

	/* Every third frame is a portrait, spanning two rows. */
	.frame--0 {
		grid-row: span 2;
		aspect-ratio: auto;
	}

	/* The frame number, printed in the corner like the edge of a film strip. */
	.frame-number {
		position: absolute;
		left: 10px;
		bottom: 8px;
		font-size: 0.72rem;
		color: var(--tcz-text-faint);
	}
</style>
