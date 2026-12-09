using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Brackets;

/// <summary>Reads tournaments' seeds and recorded winners from the database, as plain slugs for <see cref="SingleEliminationBracket"/>.</summary>
public static class BracketStore
{
    /// <summary>The seeded entrants (seed 1 first) and recorded winners of each event that has a bracket.</summary>
    public static async Task<Dictionary<int, (List<string> Seeded, Dictionary<string, string> Winners)>> ReadAsync(
        PartyDbContext db,
        IReadOnlyCollection<int> eventIds,
        CancellationToken ct)
    {
        var entrants = await db.BracketEntrants
            .Where(entrant => eventIds.Contains(entrant.EventId))
            .OrderBy(entrant => entrant.Seed)
            .Select(entrant => new { entrant.EventId, entrant.Participant.Slug })
            .ToListAsync(ct);
        var winners = await db.BracketMatchWinners
            .Where(winner => eventIds.Contains(winner.EventId))
            .Select(winner => new { winner.EventId, winner.MatchId, winner.Winner.Slug })
            .ToListAsync(ct);

        return entrants
            .GroupBy(entrant => entrant.EventId)
            .ToDictionary(
                group => group.Key,
                group => (
                    group.Select(entrant => entrant.Slug).ToList(),
                    winners.Where(winner => winner.EventId == group.Key).ToDictionary(winner => winner.MatchId, winner => winner.Slug)));
    }

    /// <summary>The bracket of each event that has one.</summary>
    public static async Task<Dictionary<int, BracketResponse>> ReadBracketsAsync(
        PartyDbContext db,
        IReadOnlyCollection<int> eventIds,
        CancellationToken ct) =>
        (await ReadAsync(db, eventIds, ct)).ToDictionary(
            stored => stored.Key,
            stored => SingleEliminationBracket.Build(stored.Value.Seeded, stored.Value.Winners));

    /// <summary>Removes an event's bracket (entrants and winners).</summary>
    public static async Task RemoveAsync(PartyDbContext db, int eventId, CancellationToken ct)
    {
        await db.BracketMatchWinners.Where(winner => winner.EventId == eventId).ExecuteDeleteAsync(ct);
        await db.BracketEntrants.Where(entrant => entrant.EventId == eventId).ExecuteDeleteAsync(ct);
    }
}
