using TheChristmasZone.Api.Features.LiveUpdates;

namespace TheChristmasZone.Api.Shared.Security;

/// <summary>
/// Ends a friend's sessions right away, after their <c>SessionVersion</c> went up and was saved (the Host reset their
/// invite code): their old token is refused on its next request, and their open live-update connections are closed.
/// When those connections try to reconnect with the old token, they get a 401 and the web app signs them out.
/// </summary>
public sealed class SessionEnder(SessionVersions versions, FriendConnections connections)
{
    public void EndSessionsOf(string slug)
    {
        versions.Forget(slug);
        connections.CloseAllOf(slug);
    }
}
