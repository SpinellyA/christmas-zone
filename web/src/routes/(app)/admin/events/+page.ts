import { eventService } from '#lib/app/services.ts';
import type { PageLoad } from './$types';

/** The program as it stands; the page keeps it current as it's edited. */
export const load: PageLoad = async () => ({ events: await eventService.getEvents() });
