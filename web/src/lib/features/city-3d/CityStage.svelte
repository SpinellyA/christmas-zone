<!--
	The city that builds itself: the real Cebu at night, seen from Busay, with the TCZ House on the ridge and a light
	for every friend on the guest list. How much of the city stands and is lit follows the countdown.
	- The photo poster (PhotoPoster) is in the prerendered page and shows at once. On a desktop with a real GPU, the
	  live map (MapLibre with the city layer) loads when the stage nears the viewport and cross-fades in once its
	  tiles and buildings have drawn. Phones, weak GPUs, reduced motion, failed or slow tiles: the photo stays.
	- Friends stand at their public (blurred) location once the Host has placed them, or on an automatic district
	  spot until then; people who live at the TCZ House are the House's light, as a small ring of their colours.
	- Pointing at a friend's light (or their name in the crew list, through `highlighted`) labels it. Tapping a light,
	  the House, or a name in the crew list (`focusOn`) flies in: the map's camera swoops close and circles slowly, or
	  the photo zooms to the pin, while their card comes in at the side (a sheet on phones). Close, Esc or a tap on
	  empty city flies back.
	- `scrubbedAt` (the landing page's build-time scrubber) shows the city at another moment; it changes nothing else.
	The picture is decoration: every name and link it shows is also in the crew list.
-->
<script lang="ts">
	import { liveClock } from '#lib/app/appState.svelte.ts';
	import { houseLightStateAt } from '#lib/features/city-lights/cityLitFraction.ts';
	import { houseLabelDetail } from '#lib/features/home/heroLines.ts';
	import type { LeaderboardEntry } from '#lib/features/leaderboard/leaderboardEntry.ts';
	import type { VenueBasics } from '#lib/features/location/venue.ts';
	import type { Participant } from '#lib/features/participants/participant.ts';
	import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
	import type { Instant } from '#lib/shared/time/partyTime.ts';
	import { CameraOrbit } from './cameraOrbit.ts';
	import type { CityArrivalGate } from './cityArrivalGate.ts';
	import { cityBuildAt } from './cityBuild.ts';
	import CityCredit from './CityCredit.svelte';
	import { CityFocusDirector, type FocusCamera } from './cityFocusDirector.ts';
	import CityFocusCard from './CityFocusCard.svelte';
	import type { CityMode } from './cityMode.ts';
	import { CityStageController } from './cityStageController.ts';
	import type { CityTransition } from './cityState.ts';
	import CityTag from './CityTag.svelte';
	import { focusTargetFor, targetKey, type CityTarget } from './cityTarget.ts';
	import { CREW_LOT_COUNT } from './crewQuarter.ts';
	import { crewTowersFor, houseResidentsOf } from './crewTowers.ts';
	import { FLY_IN, flyInCameraFor } from './flyInCamera.ts';
	import type { FlyInPhase } from './flyInMachine.ts';
	import { focusCardFor } from './focusCard.ts';
	import { personColor } from './personColor.ts';
	import PhotoPoster from './PhotoPoster.svelte';
	import { photoPinFor, type PhotoPin } from './photoPin.ts';
	import { pinNearest } from './pinPicking.ts';
	import { placeTag } from './tagPlacement.ts';
	import { towerLabelFor } from './towerLabel.ts';

	interface Props {
		party: PartyDetails;
		venue: VenueBasics;
		people: readonly Participant[];
		viewerSlug: string | null;
		/** The friend picked in the crew list (hover or focus): their tower or pin gets its label. */
		highlighted?: string | null;
		/** Hover, taps, fly-ins and the photo's lean. Off on the TV. */
		isInteractive?: boolean;
		/** How tall the House's leader is, in px. */
		houseLeader?: number;
		/** What a screen reader hears for the city. */
		label: string;
		/** A moment picked on the build-time scrubber: the city shows itself then instead of now. */
		scrubbedAt?: Instant | null;
		/** The landing page's arrival: the city waits for it to hand over before building. */
		arrivalGate?: CityArrivalGate | null;
		/** Where the photo's crop sits when the stage is wider than it (0 top, 1 bottom). */
		posterFocus?: number;
		/** Points and ranks for the card, when this visitor may read them (null: the card leaves them out). */
		loadStandings?: () => Promise<readonly LeaderboardEntry[] | null>;
	}

	let {
		party,
		venue,
		people,
		viewerSlug,
		highlighted = null,
		isInteractive = true,
		houseLeader = 56,
		label,
		scrubbedAt = null,
		arrivalGate = null,
		posterFocus = 0.435,
		loadStandings = async () => null
	}: Props = $props();

	/** The card covers this much of the stage's right side on a desktop: the camera keeps the light clear of it. */
	const CARD_SPACE = 372;
	const PHONE_MAX_WIDTH = 759;

	let host: HTMLDivElement | undefined = $state();
	let mapHost: HTMLDivElement | undefined = $state();
	let poster: PhotoPoster | undefined = $state();
	let viewWidth = $state(0);
	let mode: CityMode = $state('photo');
	let hasArrived = $state(false);
	let pointed: string | null = $state(null);
	let houseAnchor: { x: number; y: number } | null = $state(null);
	let towerAnchor: { x: number; y: number } | null = $state(null);
	let places: { name: string; at: { x: number; y: number } | null }[] = $state([]);
	let controller: CityStageController | null = null;

	let focusPhase = $state<FlyInPhase>('idle');
	let focusTarget = $state<CityTarget | null>(null);
	let photoZoomKey: string | null = $state(null);
	let standings: readonly LeaderboardEntry[] | null = $state(null);
	let hasAskedForStandings = false;
	/** Where focus was when a card opened from the crew list: it goes back there when the card closes. */
	let opener: HTMLElement | null = null;

	const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	/** Read once the page is live: the prerendered page never holds (its pins show at once). */
	let isArrivalHeld = $state(false);

	/** The moment the city shows: now, or wherever the scrubber has been dragged. */
	const shownAt = $derived(scrubbedAt ?? liveClock.now);
	const build = $derived(cityBuildAt(shownAt, party));
	const houseState = $derived(houseLightStateAt(shownAt, party));
	const houseDetail = $derived(houseLabelDetail(houseState, party, venue));
	const crew = $derived(crewTowersFor(people, viewerSlug, CREW_LOT_COUNT));
	const residentColors = $derived(houseResidentsOf(people).map((person) => personColor(person)));
	const pins: PhotoPin[] = $derived(crew.map(photoPinFor));
	const focusedSlug = $derived(focusTarget?.kind === 'person' ? focusTarget.slug : null);
	const activeSlug = $derived(pointed ?? highlighted);
	const active = $derived.by(() => {
		if (!activeSlug || activeSlug === focusedSlug) {
			return null;
		}
		const person = people.find((candidate) => candidate.slug === activeSlug);
		const tower = person ? crew.find((candidate) => candidate.slug === person.slug) : null;
		return person && tower ? { slug: person.slug, label: towerLabelFor(person, viewerSlug), color: tower.color } : null;
	});
	const card = $derived(
		focusTarget
			? focusCardFor(
					focusTarget,
					people,
					viewerSlug,
					standings,
					houseDetail.time ? `${houseDetail.text} ${houseDetail.time}` : houseDetail.text
				)
			: null
	);
	const leader = $derived(viewWidth > 0 && viewWidth < 760 ? Math.min(34, houseLeader) : houseLeader);
	const photoTransition: CityTransition = $derived(reducedMotion ? 'still' : scrubbedAt !== null ? 'scrub' : 'change');

	const director = new CityFocusDirector(reducedMotion, (phase, target) => {
		focusPhase = phase;
		focusTarget = target;
	});

	const orbit = new CameraOrbit(
		() => controller?.shownMap?.bearing ?? 0,
		(bearing) => {
			const map = controller?.shownMap;
			if (map) {
				map.bearing = bearing;
			}
		}
	);

	function isPhoneView(): boolean {
		return viewWidth > 0 && viewWidth <= PHONE_MAX_WIDTH;
	}

	function wait(ms: number): Promise<void> {
		return new Promise((resolve) => setTimeout(resolve, ms));
	}

	/** The live map's camera: fly close to the light, circle it, fly back to the overview. */
	const mapCamera: FocusCamera = {
		flyTo: async (target, animate) => {
			const map = controller?.shownMap;
			const at = map?.placeOf(targetKey(target));
			if (!map || !at) {
				return;
			}
			await map.moveTo(flyInCameraFor(at, map.bearing), {
				animate,
				durationMs: FLY_IN.durationMs,
				padding: { right: isPhoneView() ? 0 : CARD_SPACE, bottom: 0 },
				focused: true
			});
		},
		flyHome: async (animate) => {
			const map = controller?.shownMap;
			if (map) {
				await map.moveTo(map.overview(), {
					animate,
					durationMs: FLY_IN.returnMs,
					padding: { right: 0, bottom: 0 },
					focused: false
				});
			}
		},
		startOrbit: () => orbit.start(),
		stopOrbit: () => orbit.stop()
	};

	/** The photo's camera: zoom and pan the picture to the pin, and back (no circling on a photo). */
	const photoCamera: FocusCamera = {
		flyTo: (target, animate) => {
			photoZoomKey = targetKey(target);
			return wait(animate ? 1250 : 0);
		},
		flyHome: (animate) => {
			photoZoomKey = null;
			return wait(animate ? 900 : 0);
		},
		startOrbit: () => {},
		stopOrbit: () => {}
	};

	function openTarget(target: CityTarget): void {
		if (!hasAskedForStandings) {
			hasAskedForStandings = true;
			loadStandings().then(
				(entries) => (standings = entries),
				() => (standings = null)
			);
		}
		director.open(target, mode === 'map' && controller?.shownMap ? mapCamera : photoCamera);
	}

	/** Fly in to a friend (from the crew list): `from` gets focus back when the card closes. */
	export function focusOn(slug: string, from: HTMLElement | null = null): void {
		const target = focusTargetFor(slug, people);
		if (target) {
			opener = from;
			openTarget(target);
		}
	}

	function closeCard(): void {
		director.close();
		const returnTo = opener;
		opener = null;
		returnTo?.focus({ preventScroll: true });
	}

	function handleKey(event: KeyboardEvent): void {
		if (event.key === 'Escape' && director.target) {
			event.preventDefault();
			closeCard();
		}
	}

	$effect(() => {
		if (!host || !mapHost) {
			return;
		}
		const holdsArrival = arrivalGate?.isHeld ?? false;
		isArrivalHeld = holdsArrival;
		const stage = new CityStageController(
			{
				host,
				mapHost,
				reducedMotion,
				isInteractive,
				holdsArrival,
				pinAt: (event) => (host ? pinNearest(host, event.clientX, event.clientY) : null)
			},
			{
				onArrive: () => (hasArrived = true),
				onMapShown: () => {
					// A photo fly-in that's open when the map takes over flies again on the map.
					const target = director.target;
					photoZoomKey = null;
					mode = 'map';
					if (target) {
						director.open(target, mapCamera);
					}
				},
				onPhotoOnly: () => (mode = 'photo'),
				onPoint: (key) => (pointed = key),
				onTap: (key) => {
					const target = focusTargetFor(key, people);
					if (target) {
						opener = null;
						openTarget(target);
					} else if (director.target) {
						director.close();
					}
				},
				onPress: () => director.interact(),
				onMapFrame: () => {
					const map = stage.shownMap;
					houseAnchor = map?.houseAnchor() ?? null;
					towerAnchor = map && active ? map.towerAnchor(active.slug) : null;
					places = map?.placeAnchors() ?? [];
				},
				onLean: (x, y) => {
					if (!director.target) {
						poster?.lean(x, y);
					}
				}
			}
		);
		controller = stage;
		const stopWaiting = arrivalGate?.onRelease(() => stage.beginArrival());
		return () => {
			stopWaiting?.();
			director.dispose();
			orbit.stop();
			stage.stop();
			controller = null;
		};
	});

	$effect(() => {
		controller?.setState({ build, house: houseState, crew, residentColors }, scrubbedAt !== null);
	});

	$effect(() => {
		controller?.setHighlight(focusedSlug ?? activeSlug);
	});

	// Someone left the guest list (or moved into the House) while their card was open: the card goes too.
	$effect(() => {
		if (focusTarget && !card) {
			director.close();
		}
	});

	// The lean resets while the photo is zoomed in, so the pin sits where the zoom put it.
	$effect(() => {
		if (focusTarget) {
			poster?.lean(0, 0);
		}
	});
</script>

<svelte:window onkeydown={handleKey} />

<div class="city-stage" class:city-stage--focused={focusPhase !== 'idle'} bind:clientWidth={viewWidth}>
	<div class="stage" class:stage--pointing={pointed !== null} bind:this={host} role="img" aria-label={label}>
		<PhotoPoster
			bind:this={poster}
			{pins}
			{residentColors}
			zoomKey={mode === 'photo' ? photoZoomKey : null}
			cardWidth={CARD_SPACE}
			lit={build.lit}
			transition={photoTransition}
			{hasArrived}
			{isArrivalHeld}
			{houseState}
			{houseDetail}
			{active}
			showTags={mode === 'photo'}
			leans={isInteractive && !reducedMotion}
			focus={posterFocus}
			{houseLeader}
		/>
		<div class="stage-map" class:stage-map--shown={mode === 'map'} bind:this={mapHost}></div>
		{#if mode === 'map'}
			{#each places as place (place.name)}
				{#if place.at}
					<span class="stage-place" style:left="{place.at.x}px" style:top="{place.at.y}px" aria-hidden="true">
						{place.name}
					</span>
				{/if}
			{/each}
			{#if houseAnchor}
				{@const placement = placeTag(houseAnchor, { viewWidth, leader, tagHeight: 52, tagWidth: 190 })}
				<CityTag
					x="{placement.x}px"
					y="{placement.y}px"
					leader={placement.leader}
					side={placement.side}
					title="The TCZ House"
					detail={houseDetail.text}
					detailTime={houseDetail.time}
					tone="house"
					beacon={houseState === 'blazing'}
				/>
			{/if}
			{#if active && towerAnchor}
				{@const placement = placeTag(towerAnchor, { viewWidth, leader: 30, tagHeight: 56, tagWidth: 210 })}
				<CityTag
					x="{placement.x}px"
					y="{placement.y}px"
					leader={placement.leader}
					side={placement.side}
					title={active.label.title}
					detail={active.label.detail}
					photoUrl={active.label.photoUrl}
					tone={active.label.isYours ? 'yours' : active.label.isIn ? 'friend' : 'invited'}
					color={active.color}
				/>
			{/if}
		{/if}
	</div>
	{#if card}
		<CityFocusCard {card} clearsTabBar={viewerSlug !== null} onclose={closeCard} />
	{/if}
	<CityCredit {mode} />
</div>

<style>
	.city-stage {
		position: relative;
		width: 100%;
		height: 100%;
	}

	.stage {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: var(--tcz-sky);
		/* Vertical swipes still scroll the page. */
		touch-action: pan-y;
	}

	.stage--pointing {
		cursor: pointer;
	}

	/* The live map waits invisible under the photo's place, then cross-fades in over it. */
	.stage-map {
		position: absolute;
		inset: 0;
		background: var(--tcz-sky);
		opacity: 0;
		visibility: hidden;
		pointer-events: none;
	}

	.stage-map--shown {
		opacity: 1;
		visibility: visible;
	}

	@media (prefers-reduced-motion: no-preference) {
		.stage-map {
			transition:
				opacity 1.2s var(--tcz-ease),
				visibility 0s linear 1.2s;
		}

		.stage-map--shown {
			transition:
				opacity 1.2s var(--tcz-ease),
				visibility 0s;
		}
	}

	.stage-map :global(canvas) {
		outline: none;
	}

	/* The few place names: faint, on their own patch of black, never on top of the lights. */
	.stage-place {
		position: absolute;
		z-index: 1;
		padding: 1px 6px;
		background: var(--tcz-sky);
		font-size: 0.75rem;
		font-weight: 600;
		line-height: 1.4;
		color: var(--tcz-text-faint);
		white-space: nowrap;
		transform: translate(-50%, -50%);
		pointer-events: none;
	}

	/* Flown in: the overview's place names step back, so the friend's light and the card lead. */
	.city-stage--focused .stage-place {
		opacity: 0;
	}
</style>
