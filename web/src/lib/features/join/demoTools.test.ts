import { afterEach, describe, expect, it, vi } from 'vitest';
import { demoToolsEnabled } from './demoTools.ts';

describe('demo tools (pick who you are, "any six digits")', () => {
	afterEach(() => {
		vi.unstubAllEnvs();
		vi.resetModules();
	});

	it('exist on the mock data and never against the API', () => {
		expect(demoToolsEnabled(null)).toBe(true);
		expect(demoToolsEnabled('http://localhost:5300')).toBe(false);
	});

	it('are switched off by the app when VITE_API_URL is set', async () => {
		vi.stubEnv('VITE_API_URL', 'http://localhost:5300');
		vi.resetModules();

		const services = await import('#lib/app/services.ts');

		expect(services.areDemoToolsEnabled).toBe(false);
		expect(services.sessionTokens).not.toBeNull();
	});

	it('stay on when VITE_API_URL is not set', async () => {
		vi.stubEnv('VITE_API_URL', '');
		vi.resetModules();

		const services = await import('#lib/app/services.ts');

		expect(services.areDemoToolsEnabled).toBe(true);
		expect(services.sessionTokens).toBeNull();
	});
});
