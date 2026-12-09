import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { nestPrerenderedPages, plannedMoves } from './nestPrerenderedPages.ts';

describe('putting prerendered pages in folders (clean URLs on Render)', () => {
	it('moves every page but the landing page and the SPA fallback', () => {
		expect(
			plannedMoves([
				'index.html',
				'200.html',
				'join.html',
				'participants.html',
				'participants/mika.html',
				'robots.txt'
			])
		).toEqual([
			{ from: 'join.html', to: 'join/index.html' },
			{ from: 'participants.html', to: 'participants/index.html' },
			{ from: 'participants/mika.html', to: 'participants/mika/index.html' }
		]);
	});

	it('leaves a page that is already in its own folder alone', () => {
		expect(plannedMoves(['participants/index.html'])).toEqual([]);
	});

	let folder = '';
	afterEach(() => {
		if (folder) {
			rmSync(folder, { recursive: true, force: true });
		}
	});

	it('moves the files on disk, keeping their content and the app assets', () => {
		folder = mkdtempSync(join(tmpdir(), 'tcz-build-'));
		mkdirSync(join(folder, 'participants'));
		mkdirSync(join(folder, '_app'));
		writeFileSync(join(folder, 'index.html'), 'landing');
		writeFileSync(join(folder, '200.html'), 'shell');
		writeFileSync(join(folder, 'participants.html'), 'guest list');
		writeFileSync(join(folder, 'participants', 'mika.html'), 'mika');
		writeFileSync(join(folder, '_app', 'stray.html'), 'asset');

		const moves = nestPrerenderedPages(folder);

		expect(moves).toHaveLength(2);
		expect(readFileSync(join(folder, 'participants', 'index.html'), 'utf8')).toBe('guest list');
		expect(readFileSync(join(folder, 'participants', 'mika', 'index.html'), 'utf8')).toBe('mika');
		expect(readFileSync(join(folder, 'index.html'), 'utf8')).toBe('landing');
		expect(readFileSync(join(folder, '200.html'), 'utf8')).toBe('shell');
		expect(readFileSync(join(folder, '_app', 'stray.html'), 'utf8')).toBe('asset');
	});
});
