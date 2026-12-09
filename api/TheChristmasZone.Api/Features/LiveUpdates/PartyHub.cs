using Microsoft.AspNetCore.SignalR;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.LiveUpdates;

/// <summary>
/// The one SignalR hub, at <see cref="Route"/>: open pages stay connected and hear when something changes
/// (see <see cref="PartyHubEvents"/>). It only talks one way: browsers listen, they never call it.
///
/// Connecting needs the same session token as the API (Program.cs applies the SignedIn policy, and the TV may
/// connect too). Each connection joins its groups (<see cref="PartyHubGroups"/>), which decide what it hears.
/// </summary>
public sealed class PartyHub(FriendConnections friends) : Hub
{
    public const string Route = "/hubs/party";

    public override async Task OnConnectedAsync()
    {
        var user = Context.User ?? new();
        var groups = PartyHubGroups.For(user);
        if (groups.Count == 0)
        {
            Context.Abort(); // neither a friend nor the TV
            return;
        }

        foreach (var group in groups)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, group, Context.ConnectionAborted);
        }

        // Remember whose connection this is, so resetting their invite code can close it.
        if (user.FindFirst(PartyClaims.Slug)?.Value is { } slug)
        {
            friends.Add(slug, Context);
        }

        await base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        friends.Remove(Context.ConnectionId);
        return base.OnDisconnectedAsync(exception);
    }
}
