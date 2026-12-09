import { describe, expect, it } from 'vitest';
import { waitBeforeTry, wakeApi, type WakeApiOptions } from './wakeApi.ts';

/** A clock that only moves when the code under test sleeps, and a fetch that plays back answers in order. */
function fakeWorld(answers: Array<Response | Error>) {
	let clock = 0;
	const asked: string[] = [];
	const lines: string[] = [];
	const options: Omit<WakeApiOptions, 'apiUrl'> = {
		now: () => clock,
		sleep: async (ms) => {
			clock += ms;
		},
		fetch: async (url) => {
			asked.push(url);
			const answer = answers.shift() ?? new Error('connect ECONNREFUSED');
			if (answer instanceof Error) {
				throw answer;
			}
			return answer;
		},
		log: (line) => lines.push(line)
	};
	return { options, asked, lines, elapsed: () => clock };
}

describe('waking the API before prerendering', () => {
	it('waits 2, 4, 8, 16 seconds between tries, then 30 each time', () => {
		expect([2, 3, 4, 5, 6, 7, 12].map(waitBeforeTry)).toEqual([
			2000, 4000, 8000, 16000, 30000, 30000, 30000
		]);
	});

	it('is done at once when the API answers Healthy', async () => {
		const world = fakeWorld([new Response('Healthy')]);

		const result = await wakeApi({ apiUrl: 'https://tcz-api.example/', ...world.options });

		expect(result).toEqual({ isAwake: true, tries: 1, elapsedMs: 0 });
		expect(world.asked).toEqual(['https://tcz-api.example/health']);
		expect(world.lines.at(-1)).toContain('is up');
	});

	it('keeps asking while the API wakes up, then carries on', async () => {
		const world = fakeWorld([
			new Error('connect ECONNREFUSED'),
			new Response('Service Unavailable', { status: 503 }),
			new Response('Healthy')
		]);

		const result = await wakeApi({ apiUrl: 'https://tcz-api.example', ...world.options });

		expect(result.isAwake).toBe(true);
		expect(result.tries).toBe(3);
		expect(world.elapsed()).toBe(2000 + 4000);
		expect(world.lines[1]).toContain('HTTP 503');
	});

	it("doesn't take a host's waking-up page for the API", async () => {
		const world = fakeWorld([
			new Response('<html>Waking up your service</html>', { status: 200 }),
			new Response('Healthy')
		]);

		const result = await wakeApi({ apiUrl: 'https://tcz-api.example', ...world.options });

		expect(result.tries).toBe(2);
		expect(world.lines[0]).toContain('not with "Healthy"');
	});

	it('gives up within about two minutes when the API never answers', async () => {
		const world = fakeWorld([]);

		const result = await wakeApi({ apiUrl: 'https://tcz-api.example', ...world.options });

		expect(result.isAwake).toBe(false);
		// 2 + 4 + 8 + 16 + 30 + 30 = 90 s of waiting; one more 30 s wait would reach the 120 s budget.
		expect(world.elapsed()).toBe(90_000);
		expect(result.tries).toBe(7);
		expect(world.lines.at(-1)).toContain('Giving up');
	});
});
