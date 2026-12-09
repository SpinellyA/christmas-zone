import maplibregl, { type GeoJSONSource, type Map as MapLibreMap, type Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { TCZ_HOUSE } from '#lib/features/city-3d/cebuGeo.ts';
import { standingOf, type AdminLocationRow } from './adminLocationRow.ts';
import { adminMapStyle } from './adminMapStyle.ts';
import { circleRing } from './circlePolygon.ts';
import { PIN_BOUNDS } from './metroCebuBounds.ts';

export interface AdminMapEvents {
	/** The Host clicked the map (or dropped the dragged pin) with someone picked: their exact pin goes here. */
	onPick(lat: number, lng: number): void;
	/** The Host clicked someone else's pin on the map. */
	onSelect(slug: string): void;
}

/** How far around the public point the faint dashed ring reaches, in metres: "around here". */
const GHOST_RADIUS = 220;
const PINS_LAYER = 'pins';
/** What a GeoJSON source takes, from MapLibre's own types. */
type FeatureCollection = Extract<Parameters<GeoJSONSource['setData']>[0], { type: 'FeatureCollection' }>;
const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] };

/**
 * The flat top-down map in Admin → Locations (MapLibre, pitch 0, held to Metro Cebu). It shows everyone's exact pin
 * as a small light in their colour, the picked person's pin as a big one you can drag, and, for them, a faint
 * dashed ring with a ghost light where the public site shows them. It reports clicks; the page decides and saves.
 */
export class AdminMapView {
	readonly #map: MapLibreMap;
	readonly #events: AdminMapEvents;
	readonly #picked: Marker;
	readonly #pickedElement: HTMLElement;
	readonly #ghost: Marker;
	readonly #ghostLabel: HTMLElement;
	readonly #house: Marker;
	#rows: readonly AdminLocationRow[] = [];
	#selectedSlug: string | null = null;
	#isLoaded = false;

	constructor(container: HTMLElement, events: AdminMapEvents) {
		this.#events = events;
		this.#map = new maplibregl.Map({
			container,
			style: adminMapStyle(),
			center: [123.905, 10.325],
			zoom: 12.3,
			pitch: 0,
			bearing: 0,
			maxPitch: 0,
			dragRotate: false,
			pitchWithRotate: false,
			touchPitch: false,
			minZoom: 10.5,
			maxZoom: 18,
			maxBounds: [
				[PIN_BOUNDS.west - 0.02, PIN_BOUNDS.south - 0.02],
				[PIN_BOUNDS.east + 0.02, PIN_BOUNDS.north + 0.02]
			],
			attributionControl: { compact: false },
			fadeDuration: 0,
			pixelRatio: Math.min(window.devicePixelRatio || 1, 2)
		});
		this.#map.touchZoomRotate.disableRotation();
		this.#map.keyboard.disableRotation();
		this.#map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

		this.#pickedElement = markerElement('admin-pin');
		this.#picked = new maplibregl.Marker({ element: this.#pickedElement, draggable: true });
		this.#picked.on('dragend', () => {
			const at = this.#picked.getLngLat();
			this.#events.onPick(round6(at.lat), round6(at.lng));
		});

		const ghostElement = markerElement('admin-ghost');
		this.#ghostLabel = document.createElement('span');
		this.#ghostLabel.className = 'admin-ghost-label';
		ghostElement.append(this.#ghostLabel);
		this.#ghost = new maplibregl.Marker({ element: ghostElement });

		const houseElement = markerElement('admin-house');
		const houseLabel = document.createElement('span');
		houseLabel.className = 'admin-house-label';
		houseLabel.textContent = 'The TCZ House';
		houseElement.append(houseLabel);
		this.#house = new maplibregl.Marker({ element: houseElement }).setLngLat([TCZ_HOUSE.lng, TCZ_HOUSE.lat]).addTo(this.#map);

		this.#map.on('load', () => {
			this.#isLoaded = true;
			this.#map.addSource('ghost', { type: 'geojson', data: EMPTY });
			this.#map.addSource('pins', { type: 'geojson', data: EMPTY });
			this.#map.addLayer({
				id: 'ghost-ring',
				type: 'line',
				source: 'ghost',
				filter: ['==', ['get', 'part'], 'ring'],
				paint: { 'line-color': ['get', 'color'], 'line-opacity': 0.75, 'line-width': 1.5, 'line-dasharray': [3, 3] }
			});
			this.#map.addLayer({
				id: 'ghost-leader',
				type: 'line',
				source: 'ghost',
				filter: ['==', ['get', 'part'], 'leader'],
				paint: { 'line-color': '#5d6679', 'line-width': 1, 'line-dasharray': [2, 3] }
			});
			this.#map.addLayer({
				id: PINS_LAYER,
				type: 'circle',
				source: 'pins',
				paint: {
					'circle-color': ['get', 'color'],
					'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 4, 16, 7],
					'circle-opacity': ['case', ['get', 'isIn'], 0.95, 0.45],
					'circle-stroke-color': '#000000',
					'circle-stroke-width': 1.5,
					'circle-blur': 0.15
				}
			});
			this.#draw();
		});
		this.#map.on('click', (event) => {
			const hit = this.#map.getLayer(PINS_LAYER)
				? this.#map.queryRenderedFeatures(event.point, { layers: [PINS_LAYER] })[0]
				: undefined;
			const slug = hit?.properties?.slug;
			if (typeof slug === 'string') {
				this.#events.onSelect(slug);
			} else if (this.#selectedSlug) {
				this.#events.onPick(round6(event.lngLat.lat), round6(event.lngLat.lng));
			}
		});
		this.#map.on('mousemove', PINS_LAYER, () => (this.#map.getCanvas().style.cursor = 'pointer'));
		this.#map.on('mouseleave', PINS_LAYER, () => this.#updateCursor());
	}

	/** Shows the rows: everyone's pin, and the picked person's draggable pin and public point. */
	show(rows: readonly AdminLocationRow[], selectedSlug: string | null): void {
		this.#rows = rows;
		this.#selectedSlug = selectedSlug;
		this.#draw();
	}

	/** Brings the picked person into view: their pin, or the House. */
	frame(row: AdminLocationRow): void {
		const standing = standingOf(row);
		if (standing === 'placed' && row.exactLat !== null && row.exactLng !== null) {
			this.#map.easeTo({ center: [row.exactLng, row.exactLat], zoom: Math.max(this.#map.getZoom(), 14.5), duration: 600 });
		} else if (standing === 'house') {
			this.#map.easeTo({ center: [TCZ_HOUSE.lng, TCZ_HOUSE.lat], zoom: Math.max(this.#map.getZoom(), 14), duration: 600 });
		}
	}

	/** The middle of the view: where "Pin at the middle of the map" drops the pin (for keyboards). */
	centre(): { lat: number; lng: number } {
		const centre = this.#map.getCenter();
		return { lat: round6(centre.lat), lng: round6(centre.lng) };
	}

	resize(): void {
		this.#map.resize();
	}

	dispose(): void {
		this.#map.remove();
	}

	#draw(): void {
		const selected = this.#rows.find((row) => row.slug === this.#selectedSlug) ?? null;
		this.#house.getElement().classList.toggle('admin-house--picked', selected?.livesAtHouse === true);
		this.#updateCursor();

		if (selected && standingOf(selected) === 'placed' && selected.exactLat !== null && selected.exactLng !== null) {
			this.#pickedElement.style.setProperty('--person', selected.color);
			this.#pickedElement.setAttribute('aria-label', `${selected.tag}'s exact pin`);
			this.#picked.setLngLat([selected.exactLng, selected.exactLat]).addTo(this.#map);
		} else {
			this.#picked.remove();
		}

		if (selected?.location && selected.exactLat !== null && selected.exactLng !== null) {
			this.#ghost.getElement().style.setProperty('--person', selected.color);
			this.#ghostLabel.textContent = `Visitors see: around ${selected.location.area}`;
			this.#ghost.setLngLat([selected.location.lng, selected.location.lat]).addTo(this.#map);
		} else {
			this.#ghost.remove();
		}

		if (!this.#isLoaded) {
			return;
		}
		const pins: FeatureCollection = {
			type: 'FeatureCollection',
			features: this.#rows
				.filter((row) => row.slug !== this.#selectedSlug && standingOf(row) === 'placed')
				.map((row) => ({
					type: 'Feature',
					properties: { slug: row.slug, color: row.color, isIn: row.status === 'Joined' },
					geometry: { type: 'Point', coordinates: [row.exactLng ?? 0, row.exactLat ?? 0] }
				}))
		};
		(this.#map.getSource('pins') as GeoJSONSource | undefined)?.setData(pins);

		const ghost: FeatureCollection =
			selected?.location && selected.exactLat !== null && selected.exactLng !== null
				? {
						type: 'FeatureCollection',
						features: [
							{
								type: 'Feature',
								properties: { part: 'ring', color: selected.color },
								geometry: { type: 'LineString', coordinates: circleRing(selected.location, GHOST_RADIUS) }
							},
							{
								type: 'Feature',
								properties: { part: 'leader', color: selected.color },
								geometry: {
									type: 'LineString',
									coordinates: [
										[selected.exactLng, selected.exactLat],
										[selected.location.lng, selected.location.lat]
									]
								}
							}
						]
					}
				: EMPTY;
		(this.#map.getSource('ghost') as GeoJSONSource | undefined)?.setData(ghost);
	}

	#updateCursor(): void {
		this.#map.getCanvas().style.cursor = this.#selectedSlug ? 'crosshair' : '';
	}
}

function markerElement(className: string): HTMLElement {
	const element = document.createElement('div');
	element.className = className;
	return element;
}

function round6(value: number): number {
	return Math.round(value * 1e6) / 1e6;
}
