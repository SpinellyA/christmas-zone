using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Results;

/// <summary>
/// Saves an event's podium, replacing any it had (an event has at most one), or removes it. Shared by the Host's typed-in
/// results and the tournament bracket. The caller saves the changes.
/// </summary>
public static class PodiumWriter
{
    /// <param name="places">Each place (1, 2, 3), who's on it in order, and the team's name for team events.</param>
    public static async Task<EventResult> ReplaceAsync(
        PartyDbContext db,
        PartyEvent partyEvent,
        IEnumerable<(int Place, IReadOnlyList<Participant> Members, string? TeamName)> places,
        DateTimeOffset now,
        CancellationToken ct)
    {
        var result = await db.EventResults
            .Include(existing => existing.Placements)
            .FirstOrDefaultAsync(existing => existing.EventId == partyEvent.Id, ct);
        if (result is null)
        {
            result = new EventResult { Event = partyEvent };
            db.EventResults.Add(result);
        }

        result.RecordedAt = now;
        result.Placements.Clear(); // the old podium places (and their members) are deleted with them
        result.Placements.AddRange(places
            .OrderBy(place => place.Place)
            .Select(place => new PodiumPlace
            {
                Place = place.Place,
                TeamName = string.IsNullOrWhiteSpace(place.TeamName) ? null : place.TeamName,
                Members = place.Members
                    .Select((participant, index) => new PodiumPlaceMember
                    {
                        Participant = participant,
                        Position = index + 1
                    })
                    .ToList()
            }));

        return result;
    }

    /// <summary>Removes the event's podium, if it has one. True when there was one to remove.</summary>
    public static async Task<bool> RemoveAsync(PartyDbContext db, int eventId, CancellationToken ct) =>
        await db.EventResults.Where(result => result.EventId == eventId).ExecuteDeleteAsync(ct) > 0;
}
