/**
 * On Render, a build without `VITE_API_URL` would publish the demo site (made-up friends, "any six digits work")
 * as the real one. So there it stops with a message instead. Render sets `RENDER=true` in its builds; on your own
 * machine nothing changes, and `npm run build` without the variable still builds the demo.
 */
export function missingApiUrlProblem(env: {
	readonly RENDER?: string;
	readonly VITE_API_URL?: string;
}): string | null {
	const isOnRender = env.RENDER === 'true';
	const hasApiUrl = (env.VITE_API_URL ?? '').trim() !== '';
	return isOnRender && !hasApiUrl
		? "VITE_API_URL isn't set, so this would publish the demo data. Set it on the static site's Environment page " +
				'to the API address (e.g. https://tcz-api.onrender.com), then deploy again. See DEPLOY.md.'
		: null;
}
