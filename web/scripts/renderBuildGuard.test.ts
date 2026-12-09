import { describe, expect, it } from 'vitest';
import { missingApiUrlProblem } from './renderBuildGuard.ts';

describe('building on Render without the API address', () => {
	it('stops the build, saying which setting to fill in', () => {
		expect(missingApiUrlProblem({ RENDER: 'true' })).toContain('VITE_API_URL');
		expect(missingApiUrlProblem({ RENDER: 'true', VITE_API_URL: '  ' })).toContain('VITE_API_URL');
	});

	it('lets Render build the same-origin site (the API serves it)', () => {
		expect(missingApiUrlProblem({ RENDER: 'true', VITE_API_URL: '/' })).toBeNull();
	});

	it('lets Render build when a full address is there', () => {
		expect(
			missingApiUrlProblem({ RENDER: 'true', VITE_API_URL: 'https://tcz-api.onrender.com' })
		).toBeNull();
	});

	it('still builds the demo on your own machine', () => {
		expect(missingApiUrlProblem({})).toBeNull();
	});
});
