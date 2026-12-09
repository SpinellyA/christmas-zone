using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Playlist;

/// <summary>Reads songs the way the page shows them.</summary>
public static class SongQueue
{
    /// <summary>Songs still to play first, then the most hearts, then whoever asked first.</summary>
    public static Task<List<SongRequestResponse>> LoadAsync(PartyDbContext db, CancellationToken ct) =>
        db.SongRequests
            .OrderBy(song => song.IsPlayed)
            .ThenByDescending(song => song.Votes.Count)
            .ThenBy(song => song.RequestedAt)
            .Select(SongRequestResponse.FromSong)
            .ToListAsync(ct);

    /// <summary>One song as it is now, or null if there's no such song.</summary>
    public static Task<SongRequestResponse?> FindAsync(PartyDbContext db, Guid id, CancellationToken ct) =>
        db.SongRequests
            .Where(song => song.Id == id)
            .Select(SongRequestResponse.FromSong)
            .FirstOrDefaultAsync(ct);
}
