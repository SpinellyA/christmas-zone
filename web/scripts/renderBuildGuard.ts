/**
 * On Render, a build without `VITE_API_URL` would publish the demo site (made-up friends, "any six digits work")
 * as the real one. So there it stops with a message instead. Any API address is accepted, including `/` (the same
 * origin: the Docker image bakes that in, see the Dockerfile). Render sets `RENDER=true` in its builds (the Dockerfile
 * passes it in as a build argument); on your own machine nothing changes, and `npm run build` without the variable
 * still builds the demo.
 */
export function missingApiUrlProblem(env: {
	readonly RENDER?: string;
	readonly VITE_API_URL?: string;
}): string | null {
	const isOnRender = env.RENDER === 'true';
	const hasApiUrl = (env.VITE_API_URL ?? '').trim() !== '';
	return isOnRender && !hasApiUrl
		? "VITE_API_URL isn't set, so this would publish the demo data. The Dockerfile's web stage sets it to / " +
				'(the API serves the site from its own address); put that back, then deploy again. See DEPLOY.md.'
		: null;
}
