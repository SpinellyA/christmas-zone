<!--
	The city as a real photo: Cebu at night from a lookout up in Busay, cropped and darkened. It's in the prerendered
	page, so it's there at once, and it stays as the city wherever the live map can't or shouldn't run.
	- Over it: a pin for each friend in their own colour (lit when they're in, a ring while invited), and the TCZ
	  House's light on the ridge. Everything sits in shares of the photo, so it's right before any script runs.
	- With WebGL, its lights switch on to the city's lit share and it leans a little with the pointer (photoLights.ts).
	- `showTags` is off once the map has taken over; the map's own labels show instead.
	- `zoomKey` is the photo's fly-in (phones and the fallback): the picture zooms and pans so that pin (or the
	  House's) comes to the open part of the view, beside the card on a desktop or above the sheet on a phone.
-->
<script lang="ts">
	import type { HouseLightState } from '#lib/features/city-lights/cityLitFraction.ts';
	import type { HouseLabelDetail } from '#lib/features/home/heroLines.ts';
	import CityTag from './CityTag.svelte';
	import type { CityTransition } from './cityState.ts';
	import { HOUSE_KEY } from './cityTarget.ts';
	import { HOUSE_PHOTO_SPOT, type PhotoPoint } from './crewQuarter.ts';
	import { PHONE_CROP_MAX_WIDTH, PHOTO_CROPS, photoDepth, spotOnCrop } from './photoFrame.ts';
	import { PARALLAX_STRENGTH, PhotoLights } from './photoLights.ts';
	import type { PhotoPin } from './photoPin.ts';
	import { NO_ZOOM, photoZoomFor, type PhotoZoom } from './photoZoom.ts';
	import type { TowerLabel } from './towerLabel.ts';

	interface Props {
		pins: readonly PhotoPin[];
		/** The colours of the people who live at the TCZ House: a small ring of their lights around its pin. */
		residentColors?: readonly string[];
		/** The photo's fly-in: a friend's slug or the House's key to zoom to, or null for the whole view. */
		zoomKey?: string | null;
		/** How much of the stage's right side the card covers on a desktop, in px (the pin lands beside it). */
		cardWidth?: number;
		lit: number;
		/** How the next change of `lit` plays. */
		transition: CityTransition;
		/** The arrival has begun: the lights switch on and the pins strike on. */
		hasArrived: boolean;
		/** Whether the arrival is held at all on this page load (only then do pins wait for it). */
		isArrivalHeld: boolean;
		houseState: HouseLightState;
		houseDetail: HouseLabelDetail;
		/** The friend being pointed at or picked, with their label. */
		active: { slug: string; label: TowerLabel; color: string } | null;
		showTags: boolean;
		/** The pointer leans the photo (desktop, motion allowed). */
		leans: boolean;
		/** Where the crop sits vertically when the stage is wider than the photo: 0 top, 1 bottom. */
		focus?: number;
		houseLeader?: number;
	}

	let {
		pins,
		residentColors = [],
		zoomKey = null,
		cardWidth = 0,
		lit,
		transition,
		hasArrived,
		isArrivalHeld,
		houseState,
		houseDetail,
		active,
		showTags,
		leans,
		focus = 0.435,
		houseLeader = 56
	}: Props = $props();

	let image: HTMLImageElement | undefined = $state();
	let canvas: HTMLCanvasElement | undefined = $state();
	let frame: HTMLDivElement | undefined = $state();
	let lights: PhotoLights | null = $state(null);
	let isPhone = $state(false);
	let viewWidth = $state(0);
	let viewHeight = $state(0);

	const crop = $derived(isPhone ? PHOTO_CROPS.phone : PHOTO_CROPS.wide);
	const wide = PHOTO_CROPS.wide;
	const phone = PHOTO_CROPS.phone;
	const houseOnWide = spotOnCrop(HOUSE_PHOTO_SPOT, wide);
	const houseOnPhone = spotOnCrop(HOUSE_PHOTO_SPOT, phone);
	const activeSpot = $derived(active ? (pins.find((pin) => pin.slug === active.slug)?.spot ?? null) : null);
	const activeOnCrop = $derived(activeSpot ? spotOnCrop(activeSpot, crop) : null);
	const leader = $derived(viewWidth > 0 && viewWidth < 760 ? Math.min(30, houseLeader) : houseLeader);

	/** Where the zoomed-to pin sits on the crop that's showing. */
	const zoomSpot: PhotoPoint | null = $derived.by(() => {
		if (zoomKey === HOUSE_KEY) {
			return isPhone ? houseOnPhone : houseOnWide;
		}
		const pin = zoomKey ? pins.find((candidate) => candidate.slug === zoomKey) : null;
		return pin ? spotOnCrop(pin.spot, crop) : null;
	});

	/**
	 * The zoom: the picture's box is worked out the way the CSS lays it out (covering the stage, centred on a desktop
	 * at `focus`, held left on a phone), then moved so the pin lands in the open part of the view.
	 */
	const zoom: PhotoZoom = $derived.by(() => {
		if (!zoomSpot || viewWidth === 0 || viewHeight === 0) {
			return NO_ZOOM;
		}
		const frameWidth = Math.max(viewWidth, viewHeight * crop.aspect);
		const frameHeight = frameWidth / crop.aspect;
		const frame = {
			left: isPhone ? 0 : (viewWidth - frameWidth) / 2,
			top: (viewHeight - frameHeight) * (isPhone ? 0.7 : focus),
			width: frameWidth,
			height: frameHeight
		};
		const pin = { x: frame.left + zoomSpot.u * frameWidth, y: frame.top + zoomSpot.v * frameHeight };
		const open = isPhone ? viewWidth : Math.max(viewWidth * 0.4, viewWidth - cardWidth);
		return photoZoomFor({
			pin,
			frame,
			stage: { width: viewWidth, height: viewHeight },
			focus: { x: open / 2, y: viewHeight * 0.52 },
			scale: isPhone ? 2.2 : 2.4
		});
	});
	const isZoomed = $derived(zoom.scale !== 1);

	/** The House's residents' lights, a small ring around its pin. */
	function residentOffset(index: number): { x: number; y: number } {
		const angle = -Math.PI / 2 + (index / Math.max(1, residentColors.length)) * Math.PI * 2;
		return { x: Math.cos(angle) * 11, y: Math.sin(angle) * 11 };
	}

	/** Leans the photo toward a pointer position (-1 to 1 each way). */
	export function lean(x: number, y: number): void {
		lights?.lean(x, y);
	}

	export function setVisible(isVisible: boolean): void {
		lights?.setVisible(isVisible);
	}

	function percent(share: number): string {
		return `${(share * 100).toFixed(2)}%`;
	}

	$effect(() => {
		const query = matchMedia(`(max-width: ${PHONE_CROP_MAX_WIDTH}px)`);
		const update = () => (isPhone = query.matches);
		update();
		query.addEventListener('change', update);
		return () => query.removeEventListener('change', update);
	});

	// The lights start once the photo has decoded (it's the same file the picture shows).
	$effect(() => {
		const img = image;
		const surface = canvas;
		const host = frame;
		if (!img || !surface || !host) {
			return;
		}
		let started: PhotoLights | null = null;
		let isCancelled = false;
		const start = () => {
			if (isCancelled || !img.naturalWidth) {
				return;
			}
			started = PhotoLights.create(surface, img, isPhone ? PHOTO_CROPS.phone : PHOTO_CROPS.wide, {
				parallax: leans,
				onLean: (x, y) => {
					const width = host.clientWidth;
					host.style.setProperty('--lean-x', `${(-x * PARALLAX_STRENGTH * width).toFixed(2)}px`);
					host.style.setProperty('--lean-y', `${(-y * PARALLAX_STRENGTH * width * 0.5).toFixed(2)}px`);
				}
			});
			lights = started;
		};
		img.decode().then(start, start);
		const resize = new ResizeObserver(() => started?.resize());
		resize.observe(surface);
		return () => {
			isCancelled = true;
			resize.disconnect();
			started?.dispose();
			lights = null;
		};
	});

	// The crop changes at the phone breakpoint: the lights follow the new file once it has decoded.
	$effect(() => {
		const current = crop;
		const img = image;
		if (!lights || !img) {
			return;
		}
		const lightsNow = lights;
		const reload = () => lightsNow.setImage(img, current);
		if (img.complete) {
			reload();
		} else {
			img.addEventListener('load', reload, { once: true });
		}
	});

	// The first switch-on is the arrival: every light from dark. After that, changes play as asked.
	let hasSwitchedOn = false;
	$effect(() => {
		if (lights && hasArrived) {
			lights.setLit(lit, hasSwitchedOn || transition === 'still' ? transition : 'arrive');
			hasSwitchedOn = true;
		}
	});
</script>

<div
	class="poster"
	class:poster--lit={lights !== null && hasArrived}
	class:poster--held={isArrivalHeld && !hasArrived}
	class:poster--arrived={hasArrived}
	style:--wide-aspect={wide.aspect}
	style:--phone-aspect={phone.aspect}
	style:--focus={focus}
	bind:clientWidth={viewWidth}
	bind:clientHeight={viewHeight}
>
	<div
		class="poster-zoom"
		class:poster-zoom--in={isZoomed}
		style:--zoom={zoom.scale}
		style:transform="translate({zoom.x}px, {zoom.y}px) scale({zoom.scale})"
	>
	<div class="poster-frame" bind:this={frame}>
		<picture>
			<source media="(max-width: {PHONE_CROP_MAX_WIDTH}px)" type="image/avif" srcset={phone.avif} />
			<source media="(max-width: {PHONE_CROP_MAX_WIDTH}px)" type="image/webp" srcset={phone.webp} />
			<source type="image/avif" srcset={wide.avif} />
			<img class="poster-photo" src={wide.webp} alt="" width="1920" height="896" bind:this={image} />
		</picture>
		<canvas class="poster-lights" bind:this={canvas}></canvas>

		<span
			class="poster-house poster-house--{houseState}"
			class:poster-house--active={zoomKey === HOUSE_KEY}
			data-city-target={HOUSE_KEY}
			style:--wu={houseOnWide.u}
			style:--wv={houseOnWide.v}
			style:--pu={houseOnPhone.u}
			style:--pv={houseOnPhone.v}
			style:--shift={photoDepth(HOUSE_PHOTO_SPOT.v) - 0.25}
			aria-hidden="true"
		>
			{#each residentColors as color, index (index)}
				{@const offset = residentOffset(index)}
				<span
					class="house-resident"
					style:--person={color}
					style:--dx="{offset.x}px"
					style:--dy="{offset.y}px"
				></span>
			{/each}
		</span>

		{#each pins as pin, index (pin.slug)}
			{@const onWide = spotOnCrop(pin.spot, wide)}
			{@const onPhone = spotOnCrop(pin.spot, phone)}
			<span
				class="pin"
				class:pin--in={pin.isIn}
				class:pin--active={active?.slug === pin.slug || zoomKey === pin.slug}
				data-city-target={pin.slug}
				style:--wu={onWide.u}
				style:--wv={onWide.v}
				style:--pu={onPhone.u}
				style:--pv={onPhone.v}
				style:--shift={photoDepth(pin.spot.v) - 0.25}
				style:--person={pin.color}
				style:--order={index}
				aria-hidden="true"
			></span>
		{/each}

		{#if showTags && !isZoomed}
			<CityTag
				x={percent(isPhone ? houseOnPhone.u : houseOnWide.u)}
				y={percent(isPhone ? houseOnPhone.v : houseOnWide.v)}
				{leader}
				shift={photoDepth(HOUSE_PHOTO_SPOT.v) - 0.25}
				title="The TCZ House"
				detail={houseDetail.text}
				detailTime={houseDetail.time}
				tone="house"
				beacon={houseState === 'blazing'}
			/>
			{#if active && activeOnCrop && activeSpot}
				<CityTag
					x={percent(activeOnCrop.u)}
					y={percent(activeOnCrop.v)}
					leader={isPhone ? 26 : 38}
					side={activeOnCrop.u > 0.68 ? 'left' : 'right'}
					shift={photoDepth(activeSpot.v) - 0.25}
					title={active.label.title}
					detail={active.label.detail}
					photoUrl={active.label.photoUrl}
					tone={active.label.isYours ? 'yours' : active.label.isIn ? 'friend' : 'invited'}
					color={active.color}
				/>
			{/if}
		{/if}
	</div>
	</div>
</div>

<style>
	/* The photo covers the stage like object-fit: cover, but as a box, so the pins can sit in shares of it. */
	.poster {
		--aspect: var(--wide-aspect);
		position: absolute;
		inset: 0;
		overflow: hidden;
		container-type: size;
		background: var(--tcz-sky);
	}

	.poster-frame {
		--frame-width: max(100cqw, 100cqh * var(--aspect));
		position: absolute;
		left: 50%;
		top: calc((100cqh - var(--frame-width) / var(--aspect)) * var(--focus));
		width: var(--frame-width);
		aspect-ratio: var(--aspect);
		transform: translateX(-50%);
	}

	/* The photo's fly-in: one transform on the whole picture (photo, lights and pins move together). */
	.poster-zoom {
		position: absolute;
		inset: 0;
		transform-origin: 0 0;
	}

	.poster-photo,
	.poster-lights {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
	}

	/* Until the lights are drawn by the GPU, the canvas stays out of the way. */
	.poster-lights {
		opacity: 0;
	}

	.poster--lit .poster-lights {
		opacity: 1;
	}

	/* Pins and the House's light, placed in shares of the photo; they ride its lean by their depth. */
	.pin,
	.poster-house {
		--u: var(--wu);
		--v: var(--wv);
		position: absolute;
		left: calc(var(--u) * 100%);
		top: calc(var(--v) * 100%);
		translate: calc(var(--lean-x, 0px) * var(--shift)) calc(var(--lean-y, 0px) * var(--shift));
		border-radius: 50%;
		transform: translate(-50%, -50%);
		pointer-events: none;
	}

	/* A friend who's in: their own light, with a tight halo (lights may glow). Invited: a ring in their colour. */
	/* Pins keep their size on screen while the picture zooms. */
	.pin {
		width: 8px;
		height: 8px;
		scale: calc(1 / var(--zoom, 1));
		border: 1px solid color-mix(in srgb, var(--person) 70%, transparent);
		transition: scale 0.2s var(--tcz-ease);
	}

	.pin--in {
		border-color: var(--person);
		background: var(--person);
		--star: var(--person);
		--star-size: 84px;
	}

	.pin--active {
		scale: calc(1.6 / var(--zoom, 1));
	}

	.poster-house {
		width: 9px;
		height: 9px;
		scale: calc(1 / var(--zoom, 1));
		background: var(--tcz-sodium);
		--star: var(--tcz-sodium);
		--star-size: 112px;
	}

	/*
		Every light on the list is a star, as on the live map: a white-hot middle, a wide bloom in its own colour, and
		rays. The bloom and the rays are drawn behind and around the pin, and breathe slowly.
	*/
	.pin--in::before,
	.poster-house::before,
	.pin--in::after,
	.poster-house::after {
		content: '';
		position: absolute;
		left: 50%;
		top: 50%;
		width: var(--star-size);
		height: var(--star-size);
		translate: -50% -50%;
		pointer-events: none;
	}

	.pin--in::before,
	.poster-house::before {
		background: radial-gradient(
			closest-side,
			#fff 0 4%,
			color-mix(in srgb, var(--star) 85%, transparent) 10%,
			color-mix(in srgb, var(--star) 38%, transparent) 28%,
			color-mix(in srgb, var(--star) 12%, transparent) 58%,
			transparent
		);
	}

	.pin--in::after,
	.poster-house::after {
		background:
			radial-gradient(50% 1.4px at 50% 50%, #fff, var(--star) 40%, transparent),
			radial-gradient(1.4px 50% at 50% 50%, #fff, var(--star) 40%, transparent);
	}

	.poster-house--blazing {
		scale: calc(1.7 / var(--zoom, 1));
	}

	.poster-house--embers {
		opacity: 0.55;
	}

	.poster-house--active {
		scale: calc(1.6 / var(--zoom, 1));
	}

	/* The House's residents: small lights in their colours, ringed close around it. */
	.house-resident {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: var(--person);
		box-shadow: 0 0 6px 1px color-mix(in srgb, var(--person) 60%, transparent);
		transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy)));
	}

	@media (max-width: 759px) {
		.poster {
			--aspect: var(--phone-aspect);
		}

		/* Held to the left edge, so the House on the ridge stays in the picture. */
		.poster-frame {
			left: 0;
			top: calc((100cqh - var(--frame-width) / var(--aspect)) * 0.7);
			transform: none;
		}

		.pin,
		.poster-house {
			--u: var(--pu);
			--v: var(--pv);
		}
	}

	/* The arrival: held pins wait in the dark, then strike on one after another as the lights come up. */
	@media (prefers-reduced-motion: no-preference) {
		.poster-lights {
			transition: opacity 0.4s steps(2, end);
		}

		/* In on a soft spring (a touch past, then settled); back out on a plain ease. */
		.poster-zoom {
			transition: transform 0.9s var(--tcz-ease);
		}

		.poster-zoom--in {
			transition: transform 1.25s
				linear(0, 0.012 0.8%, 0.05 1.7%, 0.2 4.2%, 0.46 8.3%, 0.72 13%, 0.89 18%, 0.98 23%, 1.02 28%, 1.032 33%, 1.028 39%, 1.012 48%, 1.001 60%, 0.998 74%, 1);
		}

		.pin--in::after,
		.poster-house::after {
			animation: star-breath 3.7s ease-in-out calc(var(--order, 0) * -0.9s) infinite alternate;
		}

		.poster--held .pin {
			opacity: 0;
		}

		.poster--arrived .pin {
			animation: pin-on 0.7s steps(1, end) both;
			animation-delay: calc(1.4s + var(--order) * 0.11s);
		}
	}

	@keyframes star-breath {
		from {
			opacity: 0.6;
			scale: 0.72;
		}
	}

	@keyframes pin-on {
		0% {
			opacity: 0;
		}
		20% {
			opacity: 1;
		}
		34% {
			opacity: 0;
		}
		48% {
			opacity: 1;
		}
	}
</style>
