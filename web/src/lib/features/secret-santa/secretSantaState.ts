/** Where the draw is: names not drawn yet, drawn (each friend sees only their match), or the full circle revealed. */
export type SecretSantaState = 'NotDrawn' | 'Drawn' | 'Revealed';

export const secretSantaStates: readonly { state: SecretSantaState; label: string }[] = [
	{ state: 'NotDrawn', label: 'Not drawn yet' },
	{ state: 'Drawn', label: 'Drawn' },
	{ state: 'Revealed', label: 'Revealed' }
];
