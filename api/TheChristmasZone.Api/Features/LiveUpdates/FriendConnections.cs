using System.Collections.Concurrent;
using Microsoft.AspNetCore.SignalR;

namespace TheChristmasZone.Api.Features.LiveUpdates;

/// <summary>
/// The friends' open live-update connections, by connection id, so resetting their invite code can close that
/// friend's connections at once (see <c>SessionEnder</c>). One copy for the whole API (a singleton).
/// </summary>
public sealed class FriendConnections
{
    private readonly ConcurrentDictionary<string, (string Slug, HubCallerContext Connection)> _open = new();

    public void Add(string slug, HubCallerContext connection) =>
        _open[connection.ConnectionId] = (slug, connection);

    public void Remove(string connectionId) => _open.TryRemove(connectionId, out _);

    /// <summary>Closes every open connection signed in as this friend.</summary>
    public void CloseAllOf(string slug)
    {
        foreach (var (connectionId, open) in _open)
        {
            if (open.Slug == slug)
            {
                open.Connection.Abort();
                Remove(connectionId);
            }
        }
    }
}
