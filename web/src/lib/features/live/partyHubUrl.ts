import { PARTY_HUB_PATH } from './partyHubEvents.ts';

/**
 * The hub's address for an API base address: "http://localhost:5300" gives "http://localhost:5300/hubs/party", and
 * "/" (the API serves this site) gives "/hubs/party", which SignalR reads against the page's own address.
 */
export function partyHubUrl(apiBaseUrl: string): string {
	return `${apiBaseUrl.replace(/\/+$/, '')}${PARTY_HUB_PATH}`;
}
