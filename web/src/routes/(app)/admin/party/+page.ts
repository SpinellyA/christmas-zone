import { eventService } from '#lib/app/services.ts';
import type { PageLoad } from './$types';

/** The program, to preview how it moves with the party. */
export const load: PageLoad = async () => ({ events: await eventService.getEvents() });
