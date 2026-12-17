/**
 * The API's live-update hub (SignalR) and the messages it sends. The names match the API's
 * `Features/LiveUpdates/PartyHubEvents.cs`. Payloads are small and never private: an id, or public data.
 */
export const PARTY_HUB_PATH = '/hubs/party';

export const PARTY_HUB_EVENTS = {
	/** To everyone (the TV too): a podium was recorded, changed or removed (a bracket's too). Payload `{ gameSlug }`. */
	resultRecorded: 'ResultRecorded',
	/** To everyone (the TV too): new news. Payload: the announcement, as `GET /api/announcements` shows it. */
	announcementPosted: 'AnnouncementPosted',
	/** To friends: the draw, its state or its date changed. No payload (never the pairs). */
	secretSantaChanged: 'SecretSantaChanged',
	/** To friends: a seat was opened, claimed, changed, released or removed. Payload `{ slotId }`. */
	potluckChanged: 'PotluckChanged',
	/** To friends: a song was requested, hearted, un-hearted or played. Payload `{ songId }`. */
	songsChanged: 'SongsChanged',
	/** To friends: an activity idea was suggested, hearted, un-hearted or removed. No payload. */
	activityIdeasChanged: 'ActivityIdeasChanged',
	/**
	 * To everyone (the TV too): someone was invited, edited or taken back, or joined for the first time.
	 * Payload `{ slug }`, never a code or a link.
	 */
	guestsChanged: 'GuestsChanged',
	/** To everyone: an event was added, edited, removed or reordered, or a bracket moved. Payload `{ slug | null }`. */
	programChanged: 'ProgramChanged',
	/** To everyone: the party's dates or the draw date moved. No payload: read the party and the program again. */
	partyChanged: 'PartyChanged',
	/** To friends: the tab changed (a seat, a tank, an agreement, a paid mark, the lock). No payload, no amounts. */
	tabChanged: 'TabChanged'
} as const;

export type PartyHubEvent = (typeof PARTY_HUB_EVENTS)[keyof typeof PARTY_HUB_EVENTS];
