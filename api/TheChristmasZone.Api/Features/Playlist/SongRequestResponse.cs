using System.Linq.Expressions;

namespace TheChristmasZone.Api.Features.Playlist;

/// <summary>
/// Matches the frontend's <c>SongRequest</c> type (web/src/lib/features/playlist/songRequest.ts);
/// the voters come as a list, which the frontend turns into a set.
/// </summary>
public sealed record SongRequestResponse(
    Guid Id,
    string Title,
    string Artist,
    string RequestedBySlug,
    IReadOnlyList<string> VoterSlugs,
    bool IsPlayed)
{
    /// <summary>Builds the response inside the database query.</summary>
    public static readonly Expression<Func<SongRequest, SongRequestResponse>> FromSong = song =>
        new SongRequestResponse(
            song.Id,
            song.Title,
            song.Artist,
            song.RequestedBy.Slug,
            song.Votes
                .OrderBy(vote => vote.Participant.Id)
                .Select(vote => vote.Participant.Slug)
                .ToList(),
            song.IsPlayed);
}
