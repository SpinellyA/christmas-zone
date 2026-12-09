import { SECOND } from '#lib/shared/time/duration.ts';

/** How long each panel stays on the TV before the next one rotates in. */
export const PANEL_ROTATION_MS = 12 * SECOND;

/** How long a "Breaking" announcement takes over the whole screen. */
export const BREAKING_TAKEOVER_MS = 8 * SECOND;

/** The corner controls fade out after this long without the mouse moving. */
export const CONTROLS_HIDE_MS = 3 * SECOND;
