import { toLocal, type LngLat, type LocalPoint } from './cebuGeo.ts';

/**
 * How built-up each part of Metro Cebu is, for the fill buildings: the real centres (downtown, the Business Park,
 * IT Park, Mandaue, Lapu-Lapu) are dense and tall, and everything else is low homes along the roads.
 */
export interface CityZone {
	readonly name: string;
	readonly centre: LngLat;
	/** How far the zone's pull reaches, in metres (one standard deviation). */
	readonly reach: number;
	/** How much it adds to the chance a lot is built on. */
	readonly density: number;
	/** The tallest its towers get, in metres. */
	readonly tallest: number;
}

export const CITY_ZONES: readonly CityZone[] = [
	{ name: 'Downtown', centre: { lng: 123.8985, lat: 10.2985 }, reach: 1300, density: 0.45, tallest: 70 },
	{ name: 'Fuente and Capitol', centre: { lng: 123.8925, lat: 10.3125 }, reach: 900, density: 0.4, tallest: 90 },
	{ name: 'Cebu Business Park', centre: { lng: 123.9055, lat: 10.3185 }, reach: 700, density: 0.5, tallest: 150 },
	{ name: 'Cebu IT Park', centre: { lng: 123.9058, lat: 10.33 }, reach: 600, density: 0.5, tallest: 140 },
	{ name: 'Mandaue', centre: { lng: 123.935, lat: 10.333 }, reach: 1600, density: 0.35, tallest: 60 },
	{ name: 'Lapu-Lapu', centre: { lng: 123.958, lat: 10.312 }, reach: 1500, density: 0.3, tallest: 45 },
	{ name: 'South Road', centre: { lng: 123.884, lat: 10.287 }, reach: 1100, density: 0.2, tallest: 40 }
];

/** What a place on the plane is like: the chance a lot is built on, and how tall its tallest towers get. */
export interface ZoneCharacter {
	readonly density: number;
	readonly tallest: number;
	/** 0 in the suburbs to 1 in the heart of a centre. */
	readonly urbanity: number;
}

/** The suburbs' baseline: low homes, about one lot in four built on beside a road. */
const SUBURB = { density: 0.24, tallest: 9 };
/** The most built-up a place ever gets: this share of its lots built on. */
export const MAX_DENSITY = 0.92;

const ZONES_LOCAL = CITY_ZONES.map((zone) => ({ ...zone, at: toLocal(zone.centre) }));

export function zoneAt(point: LocalPoint): ZoneCharacter {
	let density = SUBURB.density;
	let tallest = SUBURB.tallest;
	let urbanity = 0;
	for (const zone of ZONES_LOCAL) {
		const distance = Math.hypot(point.x - zone.at.x, point.y - zone.at.y);
		const pull = Math.exp(-(distance * distance) / (2 * zone.reach * zone.reach));
		density += zone.density * pull;
		tallest = Math.max(tallest, SUBURB.tallest + (zone.tallest - SUBURB.tallest) * pull);
		urbanity = Math.max(urbanity, pull);
	}
	return { density: Math.min(MAX_DENSITY, density), tallest, urbanity };
}
