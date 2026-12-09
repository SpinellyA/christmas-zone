using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// Wishlists lock when the names are drawn (automatically at the draw date, or when the Host draws now), so Santas shop
/// for a list that holds still. Decided by the server, never the browser.
/// </summary>
public static class WishlistLock
{
    public const string LockedMessage = "Wishlists are locked. No more edits; happy shopping.";

    /// <summary>Locked once the names are drawn (Drawn or Revealed).</summary>
    public static bool IsLocked(SecretSantaState state) => state != SecretSantaState.NotDrawn;

    public static async Task<bool> IsLockedAsync(PartyDbContext db, CancellationToken ct) =>
        IsLocked(await db.PartyDetails.Select(party => party.SecretSantaState).SingleAsync(ct));
}
