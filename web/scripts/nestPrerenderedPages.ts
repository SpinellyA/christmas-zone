import { existsSync, mkdirSync, readdirSync, renameSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';

/**
 * The API (which serves the built site, see api/TheChristmasZone.Api/Shared/WebApp/WebAppRouting.cs) and most static
 * hosts serve `participants/index.html` at `/participants` (and `/participants/`), but they don't look for
 * `participants.html`. SvelteKit writes a prerendered page as `participants.html`, so without this step
 * `/participants` would get the app shell (`200.html`) instead of the real page.
 *
 * This moves every prerendered page `x.html` to `x/index.html` after the build. The root `index.html` and the
 * fallback `200.html` stay where they are. Links don't change: SvelteKit still uses addresses without a slash.
 */

export interface PageMove {
	readonly from: string;
	readonly to: string;
}

/** The files that stay put: the landing page and the SPA fallback (and any `index.html` already in a folder). */
function staysPut(file: string): boolean {
	const name = file.split('/').at(-1);
	return file === '200.html' || name === 'index.html';
}

/** Which `.html` files (paths relative to the build folder, with `/`) move where. Pure, so it can be tested. */
export function plannedMoves(htmlFiles: readonly string[]): PageMove[] {
	return htmlFiles
		.filter((file) => file.endsWith('.html') && !staysPut(file))
		.map((file) => ({ from: file, to: `${file.slice(0, -'.html'.length)}/index.html` }))
		.sort((a, b) => a.from.localeCompare(b.from));
}

/** Every `.html` file under `folder`, as paths relative to it with `/`, skipping the app's assets. */
function htmlFilesIn(folder: string, root = folder): string[] {
	return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
		const path = join(folder, entry.name);
		if (entry.isDirectory()) {
			return entry.name === '_app' ? [] : htmlFilesIn(path, root);
		}
		return entry.name.endsWith('.html') ? [relative(root, path).split(sep).join('/')] : [];
	});
}

/** Moves the pages in the build folder; returns what moved. */
export function nestPrerenderedPages(buildFolder: string): PageMove[] {
	const moves = plannedMoves(htmlFilesIn(buildFolder));
	for (const move of moves) {
		const target = join(buildFolder, move.to);
		if (existsSync(target)) {
			throw new Error(`Both ${move.from} and ${move.to} exist in ${buildFolder}; not overwriting.`);
		}
		mkdirSync(dirname(target), { recursive: true });
		renameSync(join(buildFolder, move.from), target);
	}
	return moves;
}
