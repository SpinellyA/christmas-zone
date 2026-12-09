/** "6,400": whole pesos with thousands separators, the same on every device (no `Intl`, like the times). */
export function pesos(amount: number): string {
	const sign = amount < 0 ? '−' : '';
	const digits = Math.abs(Math.round(amount)).toString();
	return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** "₱6,400" for plain text (toasts, labels for screen readers). */
export function pesoText(amount: number): string {
	return amount < 0 ? `−₱${pesos(-amount)}` : `₱${pesos(amount)}`;
}

/** Reads what someone typed as a whole number of pesos ("1,200", "₱ 900"); null when it isn't one. */
export function pesosFromInput(text: string): number | null {
	const cleaned = text.replace(/[₱,\s]/g, '');
	if (!/^\d{1,7}$/.test(cleaned)) {
		return null;
	}
	return Number(cleaned);
}
