<!--
	The flat map in Admin → Locations: a top-down Metro Cebu where the Host drops and drags exact pins. It's an aid to
	the list beside it (everything can be done from the list and its buttons too). MapLibre loads in its own chunk
	once the page is open; until then, and if the tiles can't load, the space says so.
-->
<script lang="ts">
	import type { AdminLocationRow } from './adminLocationRow.ts';
	import type { AdminMapView } from './adminMapView.ts';

	interface Props {
		rows: readonly AdminLocationRow[];
		selectedSlug: string | null;
		onpick: (lat: number, lng: number) => void;
		onselect: (slug: string) => void;
	}

	let { rows, selectedSlug, onpick, onselect }: Props = $props();

	let host: HTMLDivElement | undefined = $state();
	let view: AdminMapView | null = $state(null);
	let failed = $state(false);

	/** The middle of the map, for placing a pin from the keyboard. Null until the map is up. */
	export function centre(): { lat: number; lng: number } | null {
		return view?.centre() ?? null;
	}

	export function frame(row: AdminLocationRow): void {
		view?.frame(row);
	}

	$effect(() => {
		const container = host;
		if (!container) {
			return;
		}
		let made: AdminMapView | null = null;
		let isCancelled = false;
		import('./adminMapView.ts').then(
			({ AdminMapView }) => {
				if (isCancelled) {
					return;
				}
				made = new AdminMapView(container, {
					onPick: (lat, lng) => onpick(lat, lng),
					onSelect: (slug) => onselect(slug)
				});
				view = made;
			},
			() => (failed = true)
		);
		const resize = new ResizeObserver(() => made?.resize());
		resize.observe(container);
		return () => {
			isCancelled = true;
			resize.disconnect();
			made?.dispose();
			view = null;
		};
	});

	$effect(() => {
		view?.show(rows, selectedSlug);
	});
</script>

<div class="admin-map" class:admin-map--picking={selectedSlug !== null}>
	<div class="admin-map-canvas" bind:this={host} aria-label="Map of Metro Cebu. Pick someone in the list, then click to drop their pin." role="application"></div>
	{#if failed}
		<p class="admin-map-down">The map couldn't load. The list still works; try again in a moment.</p>
	{/if}
</div>

<style>
	.admin-map {
		position: relative;
		height: 100%;
		min-height: 320px;
		border: 1px solid var(--tcz-edge);
		border-radius: var(--tcz-radius);
		overflow: hidden;
		background: #07080b;
	}

	.admin-map-canvas {
		position: absolute;
		inset: 0;
	}

	.admin-map-down {
		position: absolute;
		inset: auto 16px 16px;
		margin: 0;
		color: var(--tcz-text-soft);
	}

	/* The picked person's exact pin: a solid light in their colour, with a city-white ring so it reads as "held". */
	.admin-map :global(.admin-pin) {
		width: 18px;
		height: 18px;
		border: 2px solid var(--tcz-city);
		border-radius: 50%;
		background: var(--person);
		box-shadow: 0 0 12px 3px color-mix(in srgb, var(--person) 55%, transparent);
		cursor: grab;
	}

	.admin-map :global(.admin-pin:active) {
		cursor: grabbing;
	}

	/* Where visitors see them: a hollow dashed light with its words on a patch of black. */
	.admin-map :global(.admin-ghost) {
		width: 12px;
		height: 12px;
		border: 1.5px dashed var(--person);
		border-radius: 50%;
		pointer-events: none;
	}

	.admin-map :global(.admin-ghost-label),
	.admin-map :global(.admin-house-label) {
		position: absolute;
		left: 50%;
		top: calc(100% + 8px);
		padding: 3px 8px 2px;
		border-radius: var(--tcz-radius-small);
		background: var(--tcz-sky);
		font-family: var(--tcz-font-body);
		font-size: 0.8rem;
		font-weight: 700;
		line-height: 1.3;
		color: var(--tcz-text);
		white-space: nowrap;
		transform: translateX(-50%);
	}

	.admin-map :global(.admin-house) {
		width: 11px;
		height: 11px;
		border-radius: 50%;
		background: var(--tcz-sodium);
		box-shadow:
			0 0 0 4px color-mix(in srgb, var(--tcz-sodium) 20%, transparent),
			0 0 14px 4px color-mix(in srgb, var(--tcz-sodium) 45%, transparent);
		pointer-events: none;
	}

	.admin-map :global(.admin-house-label) {
		top: auto;
		bottom: calc(100% + 8px);
		color: var(--tcz-sodium);
	}

	.admin-map :global(.admin-house--picked) {
		scale: 1.5;
	}

	/* MapLibre's own controls, in the site's colours. The credit line always stays on show. */
	.admin-map :global(.maplibregl-ctrl-attrib) {
		background: rgba(0, 0, 0, 0.82);
		color: var(--tcz-text-faint);
		font-family: var(--tcz-font-body);
		font-size: 0.72rem;
	}

	.admin-map :global(.maplibregl-ctrl-attrib a) {
		color: var(--tcz-text-soft);
	}

	.admin-map :global(.maplibregl-ctrl-group) {
		border: 1px solid var(--tcz-edge-bright);
		border-radius: var(--tcz-radius-control);
		background: var(--tcz-sky);
		box-shadow: none;
	}

	.admin-map :global(.maplibregl-ctrl-group button + button) {
		border-top-color: var(--tcz-edge);
	}

	.admin-map :global(.maplibregl-ctrl-group button .maplibregl-ctrl-icon) {
		filter: invert(1) brightness(0.9);
	}

	.admin-map :global(.maplibregl-canvas:focus-visible) {
		outline: 2px solid var(--tcz-city);
		outline-offset: -2px;
	}
</style>
