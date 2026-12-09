using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Events;

namespace TheChristmasZone.Api.Features.Brackets;

/// <summary>Finds the tournament a bracket route is about.</summary>
public static class TournamentLookup
{
    public const string NotATournament = "This event isn't a tournament. Set its scoring to Tournament first.";

    /// <summary>The event with this slug, or null if there's none.</summary>
    public static Task<PartyEvent?> FindAsync(PartyDbContext db, string slug, CancellationToken ct)
    {
        var lowerSlug = slug.ToLowerInvariant();
        return db.PartyEvents.FirstOrDefaultAsync(partyEvent => partyEvent.Slug == lowerSlug, ct);
    }
}
