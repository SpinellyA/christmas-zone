using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// The API's own seed has no people in it, seeding twice changes nothing, and the invite migration turns an old
/// database (with the twelve mock friends in it) into the same thing as a fresh one.
/// Each test makes its own new database in the test PostgreSQL, so the shared test party isn't touched.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class PartySeederTests(PartyApiFactory factory)
{
    /// <summary>The last migration before the invite system.</summary>
    private const string BeforeInvites = "20261125152423_StampSeededResultsNoLaterThanNow";

    private async Task<PartyDbContext> CreateFreshDatabaseAsync()
    {
        await using var main = factory.CreateDbContext();
        var connection = new NpgsqlConnectionStringBuilder(main.Database.GetConnectionString())
        {
            Database = $"seed_{Guid.NewGuid():N}"
        };
        return new PartyDbContext(new DbContextOptionsBuilder<PartyDbContext>().UseNpgsql(connection.ConnectionString).Options);
    }

    [Fact]
    public async Task A_new_database_gets_the_party_but_nobody_on_the_guest_list()
    {
        await using var db = await CreateFreshDatabaseAsync();
        await db.Database.MigrateAsync();

        await PartySeeder.SeedAsync(db, CancellationToken.None);
        await PartySeeder.SeedAsync(db, CancellationToken.None); // twice changes nothing

        Assert.Equal(0, await db.Participants.CountAsync());
        Assert.Equal(1, await db.PartyDetails.CountAsync());
        Assert.Equal(8, await db.PartyEvents.CountAsync());
        Assert.Equal(0, await db.Teams.CountAsync());
        Assert.Equal(0, await db.FaqItems.CountAsync()); // the Host writes the Info page
        Assert.Equal(0, await db.EventResults.CountAsync());
        Assert.Equal(0, await db.Announcements.CountAsync());
        Assert.Equal(0, await db.SantaPairings.CountAsync());
        Assert.Equal(0, await db.WishlistItems.CountAsync());
        Assert.Equal(0, await db.SongRequests.CountAsync());
        Assert.Equal(0, await db.PotluckSlots.CountAsync()); // friends open the seats
        Assert.Equal(0, await db.TabEntries.CountAsync());
        Assert.Equal(5, await db.Awards.CountAsync(award => award.WinnerId == null && award.Description == null));
        Assert.Equal(SecretSantaState.NotDrawn, (await db.PartyDetails.SingleAsync()).SecretSantaState);

        await db.Database.EnsureDeletedAsync();
    }

    [Fact]
    public async Task The_invite_migration_clears_the_old_mock_people_and_keeps_the_party()
    {
        await using var db = await CreateFreshDatabaseAsync();
        await db.GetService<IMigrator>().MigrateAsync(BeforeInvites);

        // A small old-style party: two mock friends, a claimed seat, an award winner, a post, a song and a draw.
        await db.Database.ExecuteSqlRawAsync("""
            INSERT INTO "PartyDetails" ("Name", "ShortName", "Tagline", "StartsAt", "EndsAt", "IsDateConfirmed",
                "SecretSantaDrawOn", "WishlistLocksOn", "GiftsDueAt", "ExchangeAt", "AwardsRevealAt", "GiftBudget",
                "SecretSantaRules", "SecretSantaState")
            VALUES ('Old party', 'OP', 'Old', now(), now(), TRUE, now(), now(), now(), now(), now(), 'P1', ARRAY[]::text[], 'Drawn');
            INSERT INTO "Participants" ("Id", "Order", "Slug", "Name", "ShortName", "Nickname", "Role", "Bio", "FunFact",
                "Token", "PinHash", "SessionVersion", "IsHost")
            VALUES (1, 1, 'andi', 'Alpha Andi', 'Andi', 'Snow Plow', 'Host', 'Bio', 'Fact', 'andi-north', NULL, 0, TRUE),
                   (2, 2, 'bea', 'Beta Bea', 'Bea', 'Blizzard', 'Guest', 'Bio', 'Fact', 'bea-glow', NULL, 0, FALSE);
            INSERT INTO "PotluckSlots" ("Id", "Category", "Position", "ClaimedById", "Dish")
            VALUES ('6f1d7c55-0d61-4a8e-9a43-3c3b2c1a0001', 'Mains', 1, 1, 'Baked ham');
            INSERT INTO "Awards" ("Position", "Name", "Description", "WinnerId")
            VALUES (1, 'Most Festive Sweater', 'Strutted the runway.', 2);
            INSERT INTO "Announcements" ("Id", "PostedAt", "Tag", "IsPinned", "Title", "Body", "AuthorId")
            VALUES ('6f1d7c55-0d61-4a8e-9a43-3c3b2c1a0002', now(), 'Info', TRUE, 'Hi', 'Hello', 1);
            INSERT INTO "SongRequests" ("Id", "Title", "Artist", "RequestedById", "RequestedAt", "IsPlayed")
            VALUES ('6f1d7c55-0d61-4a8e-9a43-3c3b2c1a0003', 'Silent Night', 'Traditional', 1, now(), FALSE);
            INSERT INTO "SantaPairings" ("GiverId", "ReceiverId") VALUES (1, 2), (2, 1);
            """);

        await db.Database.MigrateAsync();

        Assert.Equal(0, await db.Participants.CountAsync());
        Assert.Equal(0, await db.Announcements.CountAsync());
        Assert.Equal(0, await db.SongRequests.CountAsync());
        Assert.Equal(0, await db.SantaPairings.CountAsync());
        var seat = await db.PotluckSlots.SingleAsync();
        Assert.Equal(("Mains", (int?)null, "Mains"), (seat.Category, seat.ClaimedById, seat.Label));
        var award = await db.Awards.SingleAsync();
        Assert.Equal(("Most Festive Sweater", (int?)null, (string?)null), (award.Name, award.WinnerId, award.Description));
        var party = await db.PartyDetails.SingleAsync();
        Assert.Equal(("Old party", SecretSantaState.NotDrawn), (party.Name, party.SecretSantaState));

        await db.Database.EnsureDeletedAsync();
    }
}
