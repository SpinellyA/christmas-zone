using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// Lets only one change to the pairs happen at a time (a draw or a swap), by holding the party's row until the
/// transaction ends. Read the pairs after taking it.
/// </summary>
public static class SantaDrawLock
{
    public static Task TakeAsync(PartyDbContext db, CancellationToken ct) =>
        db.Database.ExecuteSqlRawAsync("""SELECT 1 FROM "PartyDetails" FOR UPDATE""", ct);
}
