import { eventService } from '#lib/app/services.ts';
import type { PageLoad } from './$types';

/** The program, for the summary on its tool. */
export const load: PageLoad = async () => ({ events: await eventService.getEvents() });
