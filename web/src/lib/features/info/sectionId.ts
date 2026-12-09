/** "What to bring" becomes "info-what-to-bring", for a heading's id. */
export function sectionIdOf(title: string): string {
	return `info-${title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')}`;
}
