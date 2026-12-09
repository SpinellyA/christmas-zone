using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using TheChristmasZone.Api.Data;
using Testcontainers.PostgreSql;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// The <c>AddFriendLocations</c> migration on a database from before it: everyone already on the list starts unplaced
/// (no pin, not at the House), and a pin can be saved afterwards. Its own throwaway PostgreSQL.
/// </summary>
public sealed class FriendLocationsMigrationTests : IAsyncLifetime
{
    private const string MigrationBeforeLocations = "20261206122410_AddParticipantColor";

    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();

    public Task InitializeAsync() => _postgres.StartAsync();

    public Task DisposeAsync() => _postgres.DisposeAsync().AsTask();

    private PartyDbContext CreateDbContext() =>
        new(new DbContextOptionsBuilder<PartyDbContext>().UseNpgsql(_postgres.GetConnectionString()).Options);

    [Fact]
    public async Task Existing_people_start_unplaced_and_can_be_placed_afterwards()
    {
        await using (var db = CreateDbContext())
        {
            await db.GetService<IMigrator>().MigrateAsync(MigrationBeforeLocations);
            await db.Database.ExecuteSqlAsync($"""
                INSERT INTO "Participants"
                    ("Slug", "Tag", "TagKey", "FullName", "Color", "InviteToken", "CodeHash", "Status", "InvitedAt", "SessionVersion", "IsHost")
                VALUES
                    ('holly', 'Holly', 'holly', 'Holly Berry', '#ff4d5e', 'token-holly', 'hash', 'Joined', now(), 0, true)
                """);

            await db.GetService<IMigrator>().MigrateAsync();
        }

        await using (var after = CreateDbContext())
        {
            var holly = await after.Participants.SingleAsync();
            Assert.Equal(((double?)null, (double?)null, false), (holly.HomeLat, holly.HomeLng, holly.LivesAtHouse));

            holly.PlaceHomeAt(10.343127, 123.912749);
            await after.SaveChangesAsync();
        }

        await using var reread = CreateDbContext();
        var placed = await reread.Participants.SingleAsync();
        Assert.Equal(((double?)10.343127, (double?)123.912749, false), (placed.HomeLat, placed.HomeLng, placed.LivesAtHouse));
    }
}
