using System.Linq.Expressions;

namespace TheChristmasZone.Api.Features.Playlist;

/// <summary>
/// A song as one friend sees it. Matches the frontend's <c>SongRequest</c> type
/// (web/src/lib/features/playlist/songRequest.ts). Hearts are only counted, never named: the first heart is whoever
/// asked, so a list of names would give an anonymous request away.
/// </summary>
/// <param name="RequestedBySlug">Null when they chose to stay anonymous.</param>
public sealed record SongRequestResponse(
    Guid Id,
    string Title,
    string Artist,
    string? RequestedBySlug,
    int Hearts,
    bool IsHearted,
    bool IsMine,
    bool IsPlayed)
{
    /// <summary>Builds the response for one friend inside the database query.</summary>
    public static Expression<Func<SongRequest, SongRequestResponse>> For(string mySlug) => song =>
        new SongRequestResponse(
            song.Id,
            song.Title,
            song.Artist,
            song.IsAnonymous ? null : song.RequestedBy.Slug,
            song.Votes.Count,
            song.Votes.Any(vote => vote.Participant.Slug == mySlug),
            song.RequestedBy.Slug == mySlug,
            song.IsPlayed);
}
