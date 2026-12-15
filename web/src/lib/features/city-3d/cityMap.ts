import maplibregl, { type Map as MapLibreMap } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { fromLocal, localBounds, METRO_CEBU, TCZ_HOUSE, toLocal, type LngLat, type LocalPoint } from './cebuGeo.ts';
import { HOUSE_KEY } from './cityTarget.ts';
import type { MapCamera } from './mapCamera.ts';
import { MAP_READY_TIMEOUT_MS, MAX_TILE_ERRORS } from './cityMode.ts';
import { CITY_PLACES } from './cityPlaces.ts';
import type { CityState, CityTransition } from './cityState.ts';
import { crewSpecs, crewTowerHeight, fillSpecs, houseSpecs, type PlacedCrewTower } from './citySpecs.ts';
import type { CrewTower } from './crewTowers.ts';
import { houseGlowFor } from './cityTween.ts';
import { CREW_LOT_CLEARANCE, CREW_TOWER_WIDTH, crewLots } from './crewQuarter.ts';
import { CityGroundwork, type GroundworkLayer } from './cityGroundwork.ts';
import { registerElevationProtocol, repairedTilesUrl } from './elevationProtocol.ts';
import { FILL_LOT, placeFillBuildings } from './fillBuildings.ts';
import { FillCityLayer } from './fillCityLayer.ts';
import { cameraFor } from './mapCamera.ts';
import { MAP_SOURCE_LIMITS, OPENFREEMAP_TILEJSON, TERRARIUM_TILES } from './mapSources.ts';
import { BUILDINGS_LAYER, nightStyle, risenHeight, TERRAIN_EXAGGERATION, WINDOW_PATTERN_ID } from './mapStyle.ts';
import { TerrainGrid } from './terrainGrid.ts';
import { RasterMask } from './rasterMask.ts';
import { pickScreenTower, type ScreenPoint, type ScreenTower } from './screenPicking.ts';
import { areasFrom, roadsFrom, URBAN_CLASSES } from './tileFeatures.ts';
import { windowPatternImage } from './windowAtlas.ts';

export interface CityMapEvents {
	/** The map, the fill and the towers have drawn their first full frame: it can be shown. */
	onReady(): void;
	/** Tiles failed or took too long: stay on the photo. */
	onFailed(reason: 'tiles-failed' | 'timed-out'): void;
	/** After every drawn frame, so labels can follow. */
	onFrame(): void;
}

/** What the fill took, for the record (the stage writes it on a data attribute). */
export interface FillStats {
	readonly buildings: number;
	readonly milliseconds: number;
	/** Where the time went: reading the tiles, placing the lots, building the GPU buffers. */
	readonly steps: string;
}

/** The House's label hangs this far above its roof, in metres. */
const HOUSE_LABEL_HEIGHT = 22;
/** OSM's buildings and window pattern are only redrawn when the build moves on this much. */
const OSM_STEP = 0.04;

/**
 * The real Cebu at night: MapLibre with the night style, and the city layer (fill, friends' towers, the TCZ House)
 * on it. It loads its tiles, builds the fill from the whole metro's roads and land use, and says when it's ready, or
 * that it gave up. Everything here runs in the browser only, in its own lazily loaded chunk.
 */
export class CityMap {
	readonly #map: MapLibreMap;
	readonly #layer: FillCityLayer;
	readonly #events: CityMapEvents;
	readonly #lots = crewLots();
	/** What the fill is laid out from; let go once it's built. */
	#groundwork: CityGroundwork | null;
	readonly #terrain: TerrainGrid;
	readonly #timeout: ReturnType<typeof setTimeout>;
	#tileErrors = 0;
	#isReady = false;
	#isDone = false;
	#hasFill = false;
	#state: CityState | null = null;
	#pendingTransition: CityTransition = 'arrive';
	#placed: PlacedCrewTower[] = [];
	#residentColors: readonly string[] | null = null;
	/** The towers as known before the map is shown, so the fill is laid out around placed friends' spots. */
	#plannedCrew: readonly CrewTower[] = [];
	/** While a fly-in holds the camera, a resize keeps it where it is instead of going back to the overview. */
	#isFocused = false;
	#osmBuilt = -1;
	#patternLit = -1;
	fillStats: FillStats | null = null;

	static async create(container: HTMLElement, events: CityMapEvents): Promise<CityMap | null> {
		registerElevationProtocol();
		const terrainLoad = TerrainGrid.load(TERRARIUM_TILES, METRO_CEBU, MAP_SOURCE_LIMITS.demMaxZoom, TERRAIN_EXAGGERATION);
		const tiles = await loadVectorTiles();
		const groundwork = tiles?.[0] ? await CityGroundwork.load(tiles[0], METRO_CEBU) : null;
		if (!tiles || !groundwork) {
			events.onFailed('tiles-failed');
			return null;
		}
		return new CityMap(container, tiles, groundwork, await terrainLoad, events);
	}

	private constructor(
		container: HTMLElement,
		vectorTiles: string[],
		groundwork: CityGroundwork,
		terrain: TerrainGrid,
		events: CityMapEvents
	) {
		this.#events = events;
		this.#groundwork = groundwork;
		this.#terrain = terrain;
		this.#layer = new FillCityLayer({ onFirstDraw: () => this.#markReady(), onFrame: () => this.#afterFrame() });
		const box = METRO_CEBU;
		this.#map = new maplibregl.Map({
			container,
			style: nightStyle({ vectorTiles, demTiles: [repairedTilesUrl(TERRARIUM_TILES)] }, 0),
			attributionControl: false,
			interactive: false,
			fadeDuration: 0,
			maxPitch: 80,
			minZoom: MAP_SOURCE_LIMITS.minZoom,
			maxZoom: MAP_SOURCE_LIMITS.maxZoom,
			maxBounds: [
				[box.west - 0.08, box.south - 0.08],
				[box.east + 0.08, box.north + 0.08]
			],
			pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
			canvasContextAttributes: { antialias: true, powerPreference: 'high-performance' },
			...cameraFor(container.clientWidth, container.clientHeight)
		});
		if (import.meta.env.DEV) {
			// For tuning the camera from the browser console while developing.
			(window as Window & { __tczMap?: MapLibreMap }).__tczMap = this.#map;
		}
		this.#map.on('styleimagemissing', (event) => {
			if (event.id === WINDOW_PATTERN_ID && !this.#map.hasImage(WINDOW_PATTERN_ID)) {
				this.#map.addImage(WINDOW_PATTERN_ID, windowPatternImage(0.5));
			}
		});
		this.#map.on('error', (event) => {
			if (this.#isReady || this.#isDone) {
				return;
			}
			this.#tileErrors++;
			if (this.#tileErrors >= MAX_TILE_ERRORS) {
				this.#fail('tiles-failed', event.error);
			}
		});
		this.#map.once('load', () => this.#map.addLayer(this.#layer));
		this.#map.on('idle', this.#handleIdle);
		this.#map.on('resize', () => {
			if (!this.#isFocused) {
				this.#map.jumpTo(cameraFor(container.clientWidth, container.clientHeight));
			}
		});
		this.#timeout = setTimeout(() => {
			if (!this.#isReady) {
				this.#fail('timed-out');
			}
		}, MAP_READY_TIMEOUT_MS);
	}

	get isReady(): boolean {
		return this.#isReady;
	}

	/** The latest city state; the first one plays the arrival when the map is ready. */
	setState(state: CityState, transition: CityTransition): void {
		const crewChanged = this.#state?.crew !== state.crew;
		this.#state = state;
		if (!this.#hasFill) {
			this.#pendingTransition = transition === 'still' ? 'still' : this.#pendingTransition;
			return;
		}
		if (crewChanged) {
			this.#placeCrew();
		}
		if (this.#residentColors?.join() !== state.residentColors.join()) {
			this.#placeHouse();
		}
		this.#layer.animateTo({ built: state.build.built, lit: state.build.lit, ...houseGlowFor(state.house) }, transition);
	}

	/** The crew as it stands while the map is still loading: only used to keep the fill clear of their spots. */
	planCrew(crew: readonly CrewTower[]): void {
		this.#plannedCrew = crew;
	}

	setHighlight(slug: string | null): void {
		const tower = this.#placed.find((placed) => placed.tower.slug === slug);
		this.#layer.setHighlight(tower ? tower.tower.slot : -1);
	}

	/** Which way the camera faces, in degrees. */
	get bearing(): number {
		return this.#map.getBearing();
	}

	set bearing(bearing: number) {
		this.#map.setBearing(bearing);
	}

	/** Where a friend's tower stands (or the House, for `HOUSE_KEY`), as a longitude and latitude. */
	placeOf(key: string): LngLat | null {
		if (key === HOUSE_KEY) {
			return TCZ_HOUSE;
		}
		const placed = this.#placed.find((candidate) => candidate.tower.slug === key);
		return placed ? fromLocal(placed.at) : null;
	}

	/**
	 * Moves the camera, flying (or jumping, with `animate` off), and settles when it's there or when another move
	 * takes over. `padding` keeps the middle of the view clear of the card. `focused` says whether the camera is now
	 * held by a fly-in (true) or back on the overview (false).
	 */
	moveTo(
		camera: MapCamera,
		options: { animate: boolean; durationMs: number; padding: { right: number; bottom: number }; focused: boolean }
	): Promise<void> {
		this.#isFocused = options.focused;
		const padding = { top: 0, left: 0, right: options.padding.right, bottom: options.padding.bottom };
		this.#map.stop();
		if (!options.animate) {
			this.#map.jumpTo({ ...camera, padding });
			return Promise.resolve();
		}
		return new Promise((resolve) => {
			// Settles on arrival, or a little after the flight's length if MapLibre had nothing to move.
			const fallback = setTimeout(resolve, options.durationMs + 400);
			this.#map.once('moveend', () => {
				clearTimeout(fallback);
				resolve();
			});
			this.#map.flyTo({ ...camera, padding, duration: options.durationMs, essential: true, curve: 1.3 });
		});
	}

	/** The overview, for a view this size: where the camera goes back to when a card closes. */
	overview(): MapCamera {
		const canvas = this.#map.getCanvas();
		return cameraFor(canvas.clientWidth, canvas.clientHeight);
	}

	/** A friend's tower or the House (`HOUSE_KEY`) under a point of the view, if any. */
	targetAt(point: ScreenPoint, slop: number): string | null {
		const tower = this.towerAt(point, slop);
		if (tower) {
			return tower;
		}
		const house = this.houseAnchor();
		const ground = (() => {
			const at = toLocal(TCZ_HOUSE);
			return this.#layer.project(at.x, at.y, this.#landmarkGround(at));
		})();
		if (!house || !ground) {
			return null;
		}
		const reach = 14 + slop;
		const isNear =
			point.x >= Math.min(house.x, ground.x) - reach &&
			point.x <= Math.max(house.x, ground.x) + reach &&
			point.y >= house.y - reach &&
			point.y <= ground.y + reach;
		return isNear ? HOUSE_KEY : null;
	}

	setVisible(isVisible: boolean): void {
		this.#layer.setVisible(isVisible);
	}

	/** The friend's tower under a point of the view (CSS pixels), if any. */
	towerAt(point: ScreenPoint, slop: number): string | null {
		const towers: ScreenTower[] = [];
		for (const placed of this.#placed) {
			const top = placed.ground + crewTowerHeight(placed.tower) * placed.tower.style.storeyShare;
			const base = this.#layer.project(placed.at.x, placed.at.y, placed.ground);
			const roof = this.#layer.project(placed.at.x, placed.at.y, top);
			const side = this.#layer.project(placed.at.x + CREW_TOWER_WIDTH / 2, placed.at.y, top);
			if (base && roof && side) {
				const halfWidth = Math.max(4, Math.abs(side.x - roof.x));
				towers.push({ slug: placed.tower.slug, base, top: roof, halfWidth, depth: roof.depth });
			}
		}
		return pickScreenTower(point, towers, slop);
	}

	/** Where the House's label hangs, in CSS pixels in the view. */
	houseAnchor(): ScreenPoint | null {
		const house = toLocal(TCZ_HOUSE);
		return this.#layer.project(house.x, house.y, this.#landmarkGround(house) + HOUSE_LABEL_HEIGHT);
	}

	/** The top of a friend's tower, where its label's leader starts. */
	towerAnchor(slug: string): ScreenPoint | null {
		const placed = this.#placed.find((candidate) => candidate.tower.slug === slug);
		if (!placed) {
			return null;
		}
		const top = placed.ground + crewTowerHeight(placed.tower) * placed.tower.style.storeyShare + 12;
		return this.#layer.project(placed.at.x, placed.at.y, top);
	}

	/** The place names' spots on screen (null when behind the camera or off the map). */
	placeAnchors(): { name: string; at: ScreenPoint | null }[] {
		const width = this.#map.getCanvas().clientWidth;
		const height = this.#map.getCanvas().clientHeight;
		return CITY_PLACES.map((place) => {
			const point = this.#map.project([place.at.lng, place.at.lat]);
			const isOnScreen = point.x > 40 && point.x < width - 40 && point.y > 16 && point.y < height - 16;
			return { name: place.name, at: isOnScreen ? { x: point.x, y: point.y } : null };
		});
	}

	dispose(): void {
		this.#isDone = true;
		clearTimeout(this.#timeout);
		this.#map.remove();
	}

	#handleIdle = (): void => {
		if (this.#hasFill || this.#isDone || !this.#map.getLayer(this.#layer.id)) {
			return;
		}
		this.#hasFill = true;
		this.#buildFill();
		this.#placeCrew();
		this.#placeHouse();
		if (this.#state) {
			const state = this.#state;
			this.#layer.animateTo(
				{ built: state.build.built, lit: state.build.lit, ...houseGlowFor(state.house) },
				this.#pendingTransition
			);
		}
	};

	#buildFill(): void {
		const groundwork = this.#groundwork;
		if (!groundwork) {
			return;
		}
		this.#groundwork = null;
		const startedAt = performance.now();
		const features = (layer: GroundworkLayer) => groundwork.features(layer);
		const house = toLocal(TCZ_HOUSE);
		const bounds = localBounds(METRO_CEBU);
		const roads = roadsFrom(features('transportation'));
		const urbanAreas = new RasterMask(areasFrom(features('landuse'), URBAN_CLASSES), bounds, FILL_LOT);
		const water = new RasterMask(areasFrom(features('water')), bounds, 16);
		const footprints = areasFrom(features('building'));
		const readAt = performance.now();
		const fill = placeFillBuildings({
			roads,
			urbanAreas,
			water,
			footprints,
			reserved: [
				{ centre: house, radius: 140 },
				...this.#lots.map((centre) => ({ centre, radius: CREW_LOT_CLEARANCE })),
				// Friends placed by the Host stand at their own (blurred) spots: keep the fill off those too.
				...(this.#state?.crew ?? this.#plannedCrew)
					.filter((tower) => tower.site.kind === 'located')
					.map((tower) => ({ centre: this.#siteOf(tower), radius: CREW_LOT_CLEARANCE }))
			],
			bounds
		});
		const placedAt = performance.now();
		this.#layer.setFill(fillSpecs(fill, (point) => this.#groundAt(point)));
		this.fillStats = {
			buildings: fill.length,
			milliseconds: Math.round(performance.now() - startedAt),
			steps: `read ${Math.round(readAt - startedAt)} place ${Math.round(placedAt - readAt)} gpu ${Math.round(performance.now() - placedAt)} roads ${roads.length}`
		};
	}

	#placeCrew(): void {
		if (!this.#state || !this.#hasFill) {
			return;
		}
		this.#placed = this.#state.crew
			.filter((tower) => tower.site.kind === 'located' || tower.site.lot < this.#lots.length)
			.map((tower) => {
				const at = this.#siteOf(tower);
				return { tower, at, ground: this.#landmarkGround(at) };
			});
		this.#layer.setCrew(crewSpecs(this.#placed));
	}

	/** A tower's spot on the local plane: its friend's public location, or its district lot. */
	#siteOf(tower: CrewTower): LocalPoint {
		return tower.site.kind === 'located' ? toLocal(tower.site.at) : this.#lots[tower.site.lot];
	}

	/** The TCZ House, with its residents' colours gathered around it. */
	#placeHouse(): void {
		if (!this.#hasFill) {
			return;
		}
		this.#residentColors = this.#state?.residentColors ?? [];
		const house = toLocal(TCZ_HOUSE);
		const { box, glows } = houseSpecs(house, (point) => this.#landmarkGround(point), this.#residentColors);
		this.#layer.setHouse(box, glows);
	}

	/** The ground's height (terrain, exaggerated as drawn) under a point. */
	/**
	 * The ground under one of the few landmarks (the House, its neighbours, the friends' towers), from MapLibre's own
	 * terrain, exactly as drawn: slower than the grid, so kept for these.
	 */
	#landmarkGround(point: LocalPoint): number {
		const at = fromLocal(point);
		return this.#map.queryTerrainElevation([at.lng, at.lat]) ?? this.#groundAt(point);
	}

	#groundAt(point: LocalPoint): number {
		return this.#terrain.heightAt(fromLocal(point));
	}

	/** Keeps OSM's own buildings and their windows in step with the city layer, a few steps at a time. */
	#afterFrame(): void {
		const built = this.#layer.uniforms.uBuilt.value;
		const lit = this.#layer.uniforms.uLit.value;
		if (Math.abs(built - this.#osmBuilt) >= OSM_STEP || (built === 1 && this.#osmBuilt !== 1)) {
			this.#osmBuilt = built;
			this.#map.setPaintProperty(BUILDINGS_LAYER, 'fill-extrusion-height', risenHeight('render_height', built));
			this.#map.setPaintProperty(BUILDINGS_LAYER, 'fill-extrusion-base', risenHeight('render_min_height', built));
		}
		if (Math.abs(lit - this.#patternLit) >= OSM_STEP * 2 && this.#map.hasImage(WINDOW_PATTERN_ID)) {
			this.#patternLit = lit;
			this.#map.updateImage(WINDOW_PATTERN_ID, windowPatternImage(lit));
		}
		this.#events.onFrame();
	}

	#markReady(): void {
		if (this.#isReady || this.#isDone) {
			return;
		}
		this.#isReady = true;
		clearTimeout(this.#timeout);
		this.#events.onReady();
	}

	#fail(reason: 'tiles-failed' | 'timed-out', error?: unknown): void {
		if (this.#isDone) {
			return;
		}
		if (error) {
			console.warn('The city map gave up; the photo stays.', error);
		}
		this.dispose();
		this.#events.onFailed(reason);
	}
}

/** OpenFreeMap's current tile URLs, from its TileJSON, or null if it can't be reached in time. */
async function loadVectorTiles(): Promise<string[] | null> {
	const abort = new AbortController();
	const timer = setTimeout(() => abort.abort(), 5000);
	try {
		const response = await fetch(OPENFREEMAP_TILEJSON, { signal: abort.signal });
		if (!response.ok) {
			return null;
		}
		const tileJson: unknown = await response.json();
		const tiles = (tileJson as { tiles?: unknown }).tiles;
		return Array.isArray(tiles) && tiles.every((tile) => typeof tile === 'string') ? tiles : null;
	} catch {
		return null;
	} finally {
		clearTimeout(timer);
	}
}
