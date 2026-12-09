import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import GlowSwatches from './GlowSwatches.svelte';

function swatchesHtml(value: string | null): string {
	return render(GlowSwatches, {
		props: { value, name: 'glow', legend: 'Pick a colour', onpick: () => {} }
	}).body;
}

describe('GlowSwatches', () => {
	it('offers the sixteen quick picks as named radios, plus a custom colour picker', () => {
		const html = swatchesHtml('#33d6f0');

		expect(html.match(/type="radio"/g)).toHaveLength(16);
		expect(html).toContain('type="color"');
		expect(html).toContain('Lantern red');
		expect(html).toContain('Custom');
	});

	it('marks the picked swatch and writes its name and value out, so colour is not the only cue', () => {
		const html = swatchesHtml('#33d6f0');

		expect(html).toMatch(/value="#33d6f0"[^>]*checked/);
		expect(html).toContain('Cyan <span class="data');
		expect(html).toContain('#33d6f0</span>');
	});

	it('calls a colour off the palette "Custom" and lights the custom swatch', () => {
		const html = swatchesHtml('#123abc');

		expect(html).toContain('swatch--custom-on');
		expect(html).not.toMatch(/type="radio"[^>]*checked/);
	});

	it('says "Automatic" when nothing is picked yet (a new invite gets a free colour)', () => {
		expect(swatchesHtml(null)).toContain('Automatic');
	});
});
