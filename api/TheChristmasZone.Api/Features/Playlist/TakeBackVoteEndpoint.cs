using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Playlist;

/// <summary>
/// <c>DELETE /api/songs/{id}/vote</c> (signed in): takes back your own heart (only yours: it's read from the token).
/// 409 on a song that's already been played. Answers with the song as it is now.
/// </summary>
public sealed class TakeBackVoteEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<SongIdRequest, SongRequestResponse>
{
    public override void Configure()
    {
        Delete("/api/songs/{id}/vote");
    }

    public override async Task HandleAsync(SongIdRequest request, CancellationToken ct)
    {
        var song = await SongQueue.FindAsync(db, request.Id, ct);
        if (song is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        if (!SongVoteRules.CanChangeVote(song.IsPlayed))
        {
            ThrowError(SongVoteRules.AlreadyPlayedMessage, StatusCodes.Status409Conflict);
        }

        var mySlug = SignedInFriend.SlugOf(User);
        if (SongVoteRules.ShouldRemoveVote(song.VoterSlugs, mySlug))
        {
            await db.SongVotes
                .Where(vote => vote.SongRequestId == song.Id && vote.Participant.Slug == mySlug)
                .ExecuteDeleteAsync(ct);
            // It's saved, so tell the other friends' open pages even if this caller has already hung up (hence no ct).
            await live.SongsChangedAsync(song.Id, CancellationToken.None);
        }

        await Send.OkAsync((await SongQueue.FindAsync(db, request.Id, ct))!, ct);
    }
}
