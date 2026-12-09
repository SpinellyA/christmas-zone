using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Tab;

/// <summary>
/// While the Host collects money, the Host locks the tab so the numbers stop moving: potluck prices, claims, waivers and
/// tanks can't change (409). Opening a new seat, agreeing and marking paid still work.
/// </summary>
public static class TabLock
{
    public const string LockedMessage =
        "The tab is locked while the Host collects, so prices, claims, waivers and tanks can't change right now.";

    public static Task<bool> IsLockedAsync(PartyDbContext db, CancellationToken ct) =>
        db.PartyDetails.Select(party => party.TabLocked).SingleAsync(ct);
}
