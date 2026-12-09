/**
 * Where the public site may show a friend: a point already blurred by the server (about 250–450 m from their real
 * pin, by a fixed secret offset of their own) and the neighbourhood it falls in ("Banilad"). The exact pin never
 * leaves Admin.
 */
export interface PublicLocation {
	readonly lat: number;
	readonly lng: number;
	/** The neighbourhood, for "around Banilad". */
	readonly area: string;
}
