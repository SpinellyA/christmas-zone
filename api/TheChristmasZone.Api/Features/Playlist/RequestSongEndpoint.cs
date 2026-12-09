using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Playlist;

/// <summary>
/// <c>POST /api/songs</c> (signed in): asks for a song. Whoever asks gives it the first heart, as on the page.
/// Answers 201 with the new request.
/// </summary>
public sealed class RequestSongEndpoint(PartyDbContext db, TimeProvider clock, PartyBroadcaster live) : Endpoint<RequestSongRequest, SongRequestResponse>
{
    public override void Configure()
    {
        Post("/api/songs");
    }

    public override async Task HandleAsync(RequestSongRequest request, CancellationToken ct)
    {
        var mySlug = SignedInFriend.SlugOf(User);
        var me = await db.Participants.FirstAsync(person => person.Slug == mySlug, ct);

        var song = new SongRequest
        {
            Id = Guid.NewGuid(),
            Title = request.Title.Trim(),
            Artist = request.Artist.Trim(),
            RequestedBy = me,
            RequestedAt = clock.GetUtcNow(),
            Votes = [new SongVote { Participant = me }]
        };
        db.SongRequests.Add(song);
        await db.SaveChangesAsync(ct);
        // It's saved, so tell the other friends' open pages even if this caller has already hung up (hence no ct).
        await live.SongsChangedAsync(song.Id, CancellationToken.None);

        await Send.ResponseAsync(
            new SongRequestResponse(song.Id, song.Title, song.Artist, me.Slug, [me.Slug], song.IsPlayed),
            StatusCodes.Status201Created, ct);
    }
}
