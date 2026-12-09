using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Awards;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.Info;
using TheChristmasZone.Api.Features.Location;
using TheChristmasZone.Api.Features.Party;

namespace TheChristmasZone.Api.Data;

/// <summary>
/// Fills an empty database with the party's details, so the site isn't blank: the party, the venue, the info pages
/// and FAQ, the first program (events) and the award categories.
///
/// No people: the guest list starts empty. The first Host comes from the settings (see
/// <c>Features/Admin/HostBootstrap.cs</c>) and everyone else is invited by the Host. So there are no results, news,
/// Secret Santa pairs, wishlists, potluck seats (friends open those) or song requests either.
///
/// It runs after migrations, through EF Core's UseSeeding/UseAsyncSeeding hooks (see Program.cs), and is safe to run
/// twice: the party and its program go in only when there's no party row yet (so a Host who removes every event doesn't
/// get them back on the next start), and the awards when their table is empty.
/// </summary>
public static class PartySeeder
{
    public static async Task SeedAsync(PartyDbContext db, CancellationToken ct)
    {
        if (!await db.PartyDetails.AnyAsync(ct))
        {
            AddParty(db);
        }

        if (!await db.Awards.AnyAsync(ct))
        {
            db.Awards.AddRange(AwardSeed.Create());
        }

        await db.SaveChangesAsync(ct);
    }

    /// <summary>The same as <see cref="SeedAsync"/>, for the <c>dotnet ef database update</c> command, which seeds synchronously.</summary>
    public static void Seed(PartyDbContext db) => SeedAsync(db, CancellationToken.None).GetAwaiter().GetResult();

    private static void AddParty(PartyDbContext db)
    {
        db.PartyDetails.Add(PartySeed.Create());
        db.Venues.Add(VenueSeed.Create());
        db.InfoSections.AddRange(InfoSeed.CreateSections());
        db.FaqItems.AddRange(InfoSeed.CreateFaq());

        var events = EventSeed.Create();
        for (var index = 0; index < events.Count; index++)
        {
            events[index].SortOrder = index + 1;
        }

        db.PartyEvents.AddRange(events);
    }
}
