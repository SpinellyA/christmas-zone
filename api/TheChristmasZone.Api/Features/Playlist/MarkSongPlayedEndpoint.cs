using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Playlist;

/// <summary><c>POST /api/songs/{id}/played</c> (Host): marks a song as played. Answers with the song.</summary>
public sealed class MarkSongPlayedEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<SongIdRequest, SongRequestResponse>
{
    public override void Configure()
    {
        Post("/api/songs/{id}/played");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(SongIdRequest request, CancellationToken ct)
    {
        var marked = await db.SongRequests
            .Where(song => song.Id == request.Id)
            .ExecuteUpdateAsync(song => song.SetProperty(played => played.IsPlayed, true), ct);
        if (marked == 0)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        // It's saved, so tell the other friends' open pages even if this caller has already hung up (hence no ct).
        await live.SongsChangedAsync(request.Id, CancellationToken.None);

        await Send.OkAsync((await SongQueue.FindAsync(db, request.Id, SignedInFriend.SlugOf(User), ct))!, ct);
    }
}
