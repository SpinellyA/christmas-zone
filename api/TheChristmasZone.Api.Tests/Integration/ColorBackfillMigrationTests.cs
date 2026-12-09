using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Participants;
using Testcontainers.PostgreSql;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// The <c>AddParticipantColor</c> migration on a database from before it: people already on the guest list get palette
/// colours in invite order, in the hand-out order, and going round again after sixteen. Its own throwaway PostgreSQL.
/// </summary>
public sealed class ColorBackfillMigrationTests : IAsyncLifetime
{
    private const string MigrationBeforeColors = "20261205171407_InvitesAndProfiles";

    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();

    public Task InitializeAsync() => _postgres.StartAsync();

    public Task DisposeAsync() => _postgres.DisposeAsync().AsTask();

    private PartyDbContext CreateDbContext() =>
        new(new DbContextOptionsBuilder<PartyDbContext>().UseNpgsql(_postgres.GetConnectionString()).Options);

    [Fact]
    public async Task Existing_people_get_palette_colours_in_invite_order()
    {
        await using (var db = CreateDbContext())
        {
            await db.GetService<IMigrator>().MigrateAsync(MigrationBeforeColors);
            for (var person = 1; person <= 18; person++)
            {
                await db.Database.ExecuteSqlAsync($"""
                    INSERT INTO "Participants"
                        ("Slug", "Tag", "TagKey", "FullName", "InviteToken", "CodeHash", "Status", "InvitedAt", "SessionVersion", "IsHost")
                    VALUES
                        ({"friend-" + person}, {"Friend " + person}, {"friend " + person}, {"Friend Number " + person},
                         {"token-" + person}, 'hash', 'Joined', now(), 0, {person == 1})
                    """);
            }

            await db.GetService<IMigrator>().MigrateAsync();
        }

        await using var after = CreateDbContext();
        var colors = await after.Participants.OrderBy(person => person.Id).Select(person => person.Color).ToListAsync();

        Assert.Equal(GlowPalette.AssignmentOrder, colors.Take(16));
        Assert.Equal(GlowPalette.AssignmentOrder.Take(2), colors.Skip(16));
    }
}
