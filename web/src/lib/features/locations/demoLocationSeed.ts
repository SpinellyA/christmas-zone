/**
 * The demo's friend locations (mock data only): the exact pins the Host would drop in Admin → Locations. They are
 * made-up spots spread over Metro Cebu, not anyone's home. The public site only ever sees them blurred.
 * Two demo people live at the TCZ House; one friend and one invited person have no pin yet, so the automatic
 * district spot still shows.
 */
export const DEMO_EXACT_PINS: Readonly<Record<string, { readonly lat: number; readonly lng: number }>> = {
	dana: { lat: 10.3452, lng: 123.9128 },
	drew: { lat: 10.3318, lng: 123.9049 },
	faye: { lat: 10.3352, lng: 123.8941 },
	mika: { lat: 10.3196, lng: 123.9172 },
	pia: { lat: 10.3402, lng: 123.9381 },
	sam: { lat: 10.3091, lng: 123.9688 },
	sky: { lat: 10.3125, lng: 123.8914 },
	tala: { lat: 10.3672, lng: 123.9161 },
	toni: { lat: 10.3203, lng: 123.9049 },
	kai: { lat: 10.2985, lng: 123.8812 }
};

/** Who lives at the TCZ House in the demo. */
export const DEMO_HOUSE_RESIDENTS: readonly string[] = ['andi', 'bea'];
