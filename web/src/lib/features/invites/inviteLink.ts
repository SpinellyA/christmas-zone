/** The full invite link to send: the site's address plus the API's "/invite/{token}". */
export function inviteLinkFor(origin: string, linkPath: string): string {
	const path = linkPath.startsWith('/') ? linkPath : `/${linkPath}`;
	return `${origin.replace(/\/+$/, '')}${path}`;
}

/** The ready-to-paste message for the group chat or a DM. */
export function inviteMessageFor(tag: string, link: string, code: string): string {
	return `Hey ${tag}! You're invited to TheChristmasZone 🎄\nLink: ${link}\nCode: ${code}`;
}
