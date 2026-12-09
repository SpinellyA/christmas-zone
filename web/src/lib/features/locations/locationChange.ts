/**
 * What the Host can do to a friend's location, as exactly one of the API's three bodies for
 * `PUT /api/admin/participants/{slug}/location`:
 * - a pin (`{ lat, lng }`), which also clears "lives at the House";
 * - lives at the TCZ House (`{ livesAtHouse: true }`), which clears the pin;
 * - clear (`{ clear: true }`): not placed, back to the automatic district spot.
 */
export type LocationChange =
	| { readonly kind: 'pin'; readonly lat: number; readonly lng: number }
	| { readonly kind: 'house' }
	| { readonly kind: 'clear' };

export type LocationChangeBody =
	| { readonly lat: number; readonly lng: number }
	| { readonly livesAtHouse: true }
	| { readonly clear: true };

export function locationChangeBody(change: LocationChange): LocationChangeBody {
	switch (change.kind) {
		case 'pin':
			return { lat: change.lat, lng: change.lng };
		case 'house':
			return { livesAtHouse: true };
		case 'clear':
			return { clear: true };
	}
}
