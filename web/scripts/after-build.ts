/**
 * Runs after `vite build` (see "build" in package.json): puts each prerendered page in its own folder
 * (`participants.html` → `participants/index.html`), the way Render's static sites look for pages.
 * Run with Node 22.18 or later, which runs TypeScript files directly.
 */
import { nestPrerenderedPages } from './nestPrerenderedPages.ts';

const moves = nestPrerenderedPages('build');
console.log(`[after-build] Moved ${moves.length} prerendered page(s) into folders for clean URLs:`);
for (const move of moves) {
	console.log(`  ${move.from} -> ${move.to}`);
}
