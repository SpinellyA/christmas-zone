/**
 * The demo's version of the API's `ParticipantSlugs`: lower case, accents dropped, anything else becomes "-",
 * and a number on the end when it's taken ("Mika the Elf" is "mika-the-elf", then "mika-the-elf-2").
 */
export function slugFromTag(tag: string, isTaken: (slug: string) => boolean): string {
	const base =
		tag
			.normalize('NFKD')
			.replace(/[̀-ͯ]/g, '')
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-+|-+$/g, '') || 'guest';
	let slug = base;
	for (let number = 2; isTaken(slug); number++) {
		slug = `${base}-${number}`;
	}
	return slug;
}
