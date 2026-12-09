import type { CityMap } from './cityMap.ts';
import { mayLoadMap, type CityModeReason } from './cityMode.ts';
import type { CityState } from './cityState.ts';
import { isTap, TAP_SLOP, type ScreenPoint } from './screenPicking.ts';
import { deviceQuality, probeGpu, wantsLessData } from './webglSupport.ts';

/** What the stage component hears back from the controller. */
export interface CityStageEvents {
	/** The city's arrival starts now: the photo's lights switch on (and the map rises, if it's up). */
	onArrive(): void;
	/** The map is ready and the arrival has begun: cross-fade from the photo to it. */
	onMapShown(): void;
	/** The map won't be shown (or has gone): the photo stays, and why. */
	onPhotoOnly(reason: CityModeReason): void;
	/** The pointer is over a friend's tower or pin, or the House (HOUSE_KEY), or none. */
	onPoint(key: string | null): void;
	/** A real tap or click on a friend's tower or pin, the House (HOUSE_KEY), or empty city (null). */
	onTap(key: string | null): void;
	/** A finger or button went down on the view (a fly-in's circle waits for it). */
	onPress(): void;
	/** The map drew a frame: labels can follow it. */
	onMapFrame(): void;
	/** The pointer moved over the stage, -1 to 1 each way: the photo leans with it. */
	onLean(x: number, y: number): void;
}

export interface CityStageOptions {
	/** The stage: pointer events are read here. */
	readonly host: HTMLElement;
	/** Where the map's canvas goes. */
	readonly mapHost: HTMLElement;
	readonly reducedMotion: boolean;
	/** Hover, taps and the lean. Off on the TV. */
	readonly isInteractive: boolean;
	/** Wait for `beginArrival()` before building (the landing page's arrival starts it when the title is lit). */
	readonly holdsArrival: boolean;
	/** The friend's pin (or the House's, as HOUSE_KEY) under a pointer event on the photo, if any. */
	readonly pinAt: (event: PointerEvent) => string | null;
}

/** Start loading the map when the stage is this close to the viewport. */
const NEAR_VIEWPORT = '300px';

/**
 * The browser glue for the city: decides whether the map may load on this device, loads it (MapLibre and three.js,
 * in their own chunk) only when the stage nears the viewport, shows it once it's ready and the arrival has begun,
 * keeps it fed with the city's state, turns pointer events into hover and taps on towers or pins, pauses the map
 * off-screen, and tears it all down. The photo poster is always there underneath. Nothing here runs in prerender.
 */
export class CityStageController {
	readonly #options: CityStageOptions;
	readonly #events: CityStageEvents;
	#map: CityMap | null = null;
	#state: CityState | null = null;
	#highlighted: string | null = null;
	#isArrivalHeld: boolean;
	#isMapShown = false;
	#isStopped = false;
	#nearObserver: IntersectionObserver | null = null;
	#visibleObserver: IntersectionObserver | null = null;
	#isOnScreen = true;
	#press: { pointerId: number; start: ScreenPoint; target: string | null } | null = null;

	constructor(options: CityStageOptions, events: CityStageEvents) {
		this.#options = options;
		this.#events = events;
		this.#isArrivalHeld = options.holdsArrival;
		this.#listen();
		if (!this.#isArrivalHeld) {
			queueMicrotask(() => events.onArrive());
		}
		const gpu = probeGpu();
		const allowed = mayLoadMap({
			prefersReducedMotion: options.reducedMotion,
			hasWebGL2: gpu.hasWebGL2,
			deviceQuality: deviceQuality(gpu, options.host.clientWidth || window.innerWidth),
			saveData: wantsLessData()
		});
		if (allowed !== 'map') {
			queueMicrotask(() => events.onPhotoOnly(allowed));
			return;
		}
		this.#nearObserver = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					this.#nearObserver?.disconnect();
					void this.#loadMap();
				}
			},
			{ rootMargin: NEAR_VIEWPORT }
		);
		this.#nearObserver.observe(options.host);
	}

	/** The map, once it's showing (for its labels' anchors). */
	get shownMap(): CityMap | null {
		return this.#isMapShown ? this.#map : null;
	}

	setState(state: CityState, isScrubbing = false): void {
		this.#state = state;
		this.#map?.planCrew(state.crew);
		if (this.#isMapShown) {
			this.#map?.setState(state, isScrubbing ? 'scrub' : 'change');
		}
	}

	/** Lets a held city build: the photo's lights now, the map as soon as it's ready. Safe to repeat. */
	beginArrival(): void {
		if (!this.#isArrivalHeld) {
			return;
		}
		this.#isArrivalHeld = false;
		this.#events.onArrive();
		this.#showMapIfReady();
	}

	setHighlight(slug: string | null): void {
		this.#highlighted = slug;
		this.#map?.setHighlight(slug);
	}

	stop(): void {
		this.#isStopped = true;
		this.#nearObserver?.disconnect();
		this.#visibleObserver?.disconnect();
		document.removeEventListener('visibilitychange', this.#handleVisibility);
		const host = this.#options.host;
		host.removeEventListener('pointerdown', this.#handleDown);
		host.removeEventListener('pointermove', this.#handleMove);
		host.removeEventListener('pointerup', this.#handleUp);
		host.removeEventListener('pointercancel', this.#handleCancel);
		host.removeEventListener('pointerleave', this.#handleLeave);
		this.#map?.dispose();
		this.#map = null;
	}

	async #loadMap(): Promise<void> {
		try {
			const { CityMap } = await import('./cityMap.ts');
			if (this.#isStopped) {
				return;
			}
			this.#map = await CityMap.create(this.#options.mapHost, {
				onReady: () => this.#showMapIfReady(),
				onFailed: (reason) => this.#dropMap(reason),
				onFrame: () => this.#events.onMapFrame()
			});
			if (this.#isStopped) {
				this.#map?.dispose();
			} else if (this.#state) {
				this.#map?.planCrew(this.#state.crew);
			}
		} catch (error) {
			console.warn('The city map could not start; the photo stays.', error);
			this.#dropMap('tiles-failed');
		}
	}

	#showMapIfReady(): void {
		const map = this.#map;
		if (!map?.isReady || this.#isArrivalHeld || this.#isMapShown || this.#isStopped) {
			return;
		}
		this.#isMapShown = true;
		map.setHighlight(this.#highlighted);
		if (this.#state) {
			map.setState(this.#state, 'arrive');
		}
		this.#watchVisibility();
		this.#mapHostData(map);
		this.#events.onMapShown();
	}

	#dropMap(reason: CityModeReason): void {
		this.#map?.dispose();
		this.#map = null;
		this.#isMapShown = false;
		if (!this.#isStopped) {
			this.#events.onPhotoOnly(reason);
		}
	}

	/** For checking in the browser: how big the fill came out and how long it took. */
	#mapHostData(map: CityMap): void {
		if (map.fillStats) {
			this.#options.mapHost.dataset.fillBuildings = String(map.fillStats.buildings);
			this.#options.mapHost.dataset.fillMs = String(map.fillStats.milliseconds);
			this.#options.mapHost.dataset.fillSteps = map.fillStats.steps;
		}
	}

	#watchVisibility(): void {
		this.#visibleObserver = new IntersectionObserver((entries) => {
			this.#isOnScreen = entries.some((entry) => entry.isIntersecting);
			this.#handleVisibility();
		});
		this.#visibleObserver.observe(this.#options.host);
		document.addEventListener('visibilitychange', this.#handleVisibility);
	}

	#handleVisibility = (): void => {
		this.#map?.setVisible(this.#isOnScreen && document.visibilityState === 'visible');
	};

	#listen(): void {
		if (!this.#options.isInteractive) {
			return;
		}
		const host = this.#options.host;
		host.addEventListener('pointerdown', this.#handleDown);
		host.addEventListener('pointermove', this.#handleMove);
		host.addEventListener('pointerup', this.#handleUp);
		host.addEventListener('pointercancel', this.#handleCancel);
		host.addEventListener('pointerleave', this.#handleLeave);
	}

	#pointFrom(event: PointerEvent): ScreenPoint {
		const box = this.#options.host.getBoundingClientRect();
		return { x: event.clientX - box.left, y: event.clientY - box.top };
	}

	#targetAt(event: PointerEvent): string | null {
		if (this.#isMapShown && this.#map) {
			return this.#map.targetAt(this.#pointFrom(event), TAP_SLOP);
		}
		return this.#options.pinAt(event);
	}

	#handleDown = (event: PointerEvent): void => {
		this.#events.onPress();
		this.#press = { pointerId: event.pointerId, start: this.#pointFrom(event), target: this.#targetAt(event) };
	};

	#handleMove = (event: PointerEvent): void => {
		if (event.pointerType !== 'mouse') {
			return;
		}
		this.#events.onPoint(this.#targetAt(event));
		if (!this.#options.reducedMotion) {
			const box = this.#options.host.getBoundingClientRect();
			this.#events.onLean(((event.clientX - box.left) / box.width) * 2 - 1, ((event.clientY - box.top) / box.height) * 2 - 1);
		}
	};

	#handleUp = (event: PointerEvent): void => {
		const press = this.#press;
		this.#press = null;
		if (!press || press.pointerId !== event.pointerId) {
			return;
		}
		const target = this.#targetAt(event);
		if (isTap(press.start, this.#pointFrom(event), press.target, target)) {
			this.#events.onTap(target);
		}
	};

	#handleCancel = (): void => {
		this.#press = null;
	};

	#handleLeave = (event: PointerEvent): void => {
		if (event.pointerType !== 'mouse') {
			return;
		}
		this.#events.onPoint(null);
		this.#events.onLean(0, 0);
	};
}
