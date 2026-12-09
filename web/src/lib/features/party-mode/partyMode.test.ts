import { describe, expect, it } from 'vitest';
import { PartyPanelRotation, partyPanelLabels, partyPanels } from './partyPanelRotation.ts';

describe('Party Mode', () => {
	it('the panels rotate in order and wrap around', () => {
		const rotation = new PartyPanelRotation();
		const seen = [];
		for (let turn = 0; turn <= partyPanels.length; turn++) {
			seen.push(rotation.current);
			rotation.advance();
		}

		expect(seen.slice(0, partyPanels.length)).toEqual([...partyPanels]);
		expect(seen.at(-1)).toBe(partyPanels[0]);
	});

	it('every panel has its own short name for the row of panel lights', () => {
		const labels = partyPanels.map((panel) => partyPanelLabels[panel]);

		expect(labels.every((label) => label.length > 0)).toBe(true);
		expect(new Set(labels).size).toBe(partyPanels.length);
	});
});
