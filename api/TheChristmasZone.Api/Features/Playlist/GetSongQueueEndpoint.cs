using FastEndpoints;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Playlist;

/// <summary><c>GET /api/songs</c> (signed in): the request queue, unplayed first, most hearts first.</summary>
public sealed class GetSongQueueEndpoint(PartyDbContext db) : EndpointWithoutRequest<List<SongRequestResponse>>
{
    public override void Configure()
    {
        Get("/api/songs");
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await SongQueue.LoadAsync(db, SignedInFriend.SlugOf(User), ct), ct);
}
