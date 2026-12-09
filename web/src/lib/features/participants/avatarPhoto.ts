/**
 * The photo an avatar should show: the person's own, unless it has already failed to load,
 * in which case (or when there is none) the avatar shows the standard default picture.
 */
export function shownPhotoUrl(photoUrl: string | null, brokenPhotoUrl: string | null): string | null {
	return photoUrl && photoUrl !== brokenPhotoUrl ? photoUrl : null;
}
