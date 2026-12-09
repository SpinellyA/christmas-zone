import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { missingApiUrlProblem } from './scripts/renderBuildGuard.ts';
import { failOnUnexpectedUnseenRoutes } from './scripts/unseenRoutes.ts';
import { wakeApi } from './scripts/wakeApi.ts';

/**
 * `vite build` with VITE_API_URL set prerenders the public pages from the API, so wake it first (it may be asleep or
 * still deploying). If it doesn't answer within about two minutes, the build carries on with the neutral shell
 * (no people) instead of failing; see src/lib/app/prerender/prerenderData.ts. Dev, preview and tests skip this.
 */
async function apiAnsweredAtBuild(command: string, mode: string): Promise<boolean> {
	if (command !== 'build') {
		return true;
	}
	const apiUrl = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL?.trim();
	const problem = missingApiUrlProblem({ RENDER: process.env.RENDER, VITE_API_URL: apiUrl });
	if (problem) {
		throw new Error(problem);
	}
	if (!apiUrl) {
		return true; // the demo data: nothing to wake
	}
	// SvelteKit loads this config more than once per build (its later steps inherit this variable): ask only once.
	const earlierAnswer = process.env.TCZ_API_ANSWERED_AT_BUILD;
	if (earlierAnswer !== undefined) {
		return earlierAnswer === 'true';
	}
	const { isAwake } = await wakeApi({ apiUrl });
	process.env.TCZ_API_ANSWERED_AT_BUILD = String(isAwake);
	console.log(
		isAwake
			? `[prerender] Building the public pages from the API at ${apiUrl}.`
			: `[prerender] The API at ${apiUrl} didn't answer, so the public pages are built as a neutral shell ` +
					'(no people, no program, no player cards). Browsers load the real data from the API when a page opens. ' +
					'Redeploy the site once the API is up to get full link previews.'
	);
	return isAwake;
}

export default defineConfig(async ({ command, mode }) => ({
	// 5173 is taken by another project on this machine.
	server: { port: 5186, strictPort: true },
	preview: { port: 5187, strictPort: true },
	define: {
		__TCZ_API_ANSWERED_AT_BUILD__: JSON.stringify(await apiAnsweredAtBuild(command, mode))
	},
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// Public pages are prerendered to HTML; every other address falls back to the SPA page.
			// scripts/after-build.ts then moves each page into its own folder (participants/index.html) for Render.
			adapter: adapter({ fallback: '200.html' }),
			// Asset links start at the site root (/_app/...), so a page works at /participants and /participants/ alike.
			paths: { relative: false },
			// With nobody on the guest list there are no player cards to prerender; that's fine (see the function).
			prerender: { handleUnseenRoutes: failOnUnexpectedUnseenRoutes }
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}', 'scripts/**/*.{test,spec}.ts'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
}));
