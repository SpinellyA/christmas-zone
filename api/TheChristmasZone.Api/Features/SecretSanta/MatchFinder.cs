using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>Looks up who a friend buys for. Shared by "my match" and "my match's wishlist".</summary>
public static class MatchFinder
{
    /// <summary>The receiver's slug, or null while the names aren't drawn (or this friend isn't in the draw).</summary>
    public static async Task<string?> ReceiverSlugForAsync(PartyDbContext db, string giverSlug, CancellationToken ct)
    {
        var state = await db.PartyDetails.Select(party => party.SecretSantaState).SingleAsync(ct);
        if (state == SecretSantaState.NotDrawn)
        {
            return null;
        }

        return await db.SantaPairings
            .Where(pairing => pairing.Giver.Slug == giverSlug)
            .Select(pairing => pairing.Receiver.Slug)
            .FirstOrDefaultAsync(ct);
    }
}
