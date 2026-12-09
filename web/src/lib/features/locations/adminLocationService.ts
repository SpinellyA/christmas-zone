import type { AdminLocationRow } from './adminLocationRow.ts';
import type { LocationChange } from './locationChange.ts';

/**
 * The Host's location tools. Refusals throw an `ApiProblem` with the server's words (or the demo's same words):
 * a pin outside Metro Cebu (400), someone who isn't on the guest list (404).
 */
export interface AdminLocationService {
	/** Everyone on the guest list, in invite order, with their exact pin and their public point. */
	list(): Promise<readonly AdminLocationRow[]>;
	/** Saves one change and answers with the row as it now stands (including the new blurred point). */
	set(slug: string, change: LocationChange): Promise<AdminLocationRow>;
}
