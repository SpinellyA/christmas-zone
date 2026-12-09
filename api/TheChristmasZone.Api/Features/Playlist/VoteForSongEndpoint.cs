using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Playlist;

/// <summary>
/// <c>PUT /api/songs/{id}/vote</c> (signed in): hearts a song as you. Doing it twice still counts once.
/// 409 on a song that's already been played. Answers with the song as it is now.
/// </summary>
public sealed class VoteForSongEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<SongIdRequest, SongRequestResponse>
{
    public override void Configure()
    {
        Put("/api/songs/{id}/vote");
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
        if (SongVoteRules.ShouldAddVote(song.VoterSlugs, mySlug))
        {
            var myId = await db.Participants.Where(person => person.Slug == mySlug).Select(person => person.Id).FirstAsync(ct);
            db.SongVotes.Add(new SongVote { SongRequestId = song.Id, ParticipantId = myId });
            await db.SaveChangesAsync(ct);
            // It's saved, so tell the other friends' open pages even if this caller has already hung up (hence no ct).
            await live.SongsChangedAsync(song.Id, CancellationToken.None);
        }

        await Send.OkAsync((await SongQueue.FindAsync(db, request.Id, ct))!, ct);
    }
}
