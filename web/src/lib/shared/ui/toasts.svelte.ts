export type ToastTone = 'info' | 'success' | 'warning';

export interface Toast {
	readonly id: number;
	readonly message: string;
	readonly tone: ToastTone;
}

const VISIBLE_FOR_MS = 4500;

/** Short messages at the bottom of the screen ("Link copied", "New announcement: ..."). */
export class Toasts {
	items: Toast[] = $state([]);
	#nextId = 1;

	show(message: string, tone: ToastTone = 'info'): void {
		const toast = { id: this.#nextId++, message, tone };
		this.items = [...this.items, toast];
		setTimeout(() => this.dismiss(toast.id), VISIBLE_FOR_MS);
	}

	dismiss(id: number): void {
		this.items = this.items.filter((toast) => toast.id !== id);
	}
}
