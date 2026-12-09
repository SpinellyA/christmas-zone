using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.Potluck;
using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Shared.Time;
using Testcontainers.PostgreSql;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// The <c>EventsPotluckTabAndDrawDate</c> migration on a database from before it: games and schedule rows become events
/// (keeping their teams and results, so the leaderboard is unchanged), seats keep their dish as their label, "Ice"
/// becomes "Ice &amp; Utilities", and the wishlist-lock date becomes the draw date. Its own throwaway PostgreSQL.
/// </summary>
public sealed class EventsMigrationTests : IAsyncLifetime
{
    private const string MigrationBeforeEvents = "20261206232326_AddFriendLocations";

    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();

    public Task InitializeAsync() => _postgres.StartAsync();

    public Task DisposeAsync() => _postgres.DisposeAsync().AsTask();

    private PartyDbContext CreateDbContext() =>
        new(new DbContextOptionsBuilder<PartyDbContext>().UseNpgsql(_postgres.GetConnectionString()).Options);

    [Fact]
    public async Task Existing_games_schedule_results_and_seats_are_carried_over()
    {
        await using (var db = CreateDbContext())
        {
            await db.GetService<IMigrator>().MigrateAsync(MigrationBeforeEvents);
            // A party from 7 PM (11:00 UTC) to 3 AM; wishlists locked on Dec 9 (15:59 UTC).
            await db.Database.ExecuteSqlRawAsync("""
                INSERT INTO "PartyDetails" ("Name", "ShortName", "Tagline", "StartsAt", "EndsAt", "IsDateConfirmed",
                    "SecretSantaDrawOn", "WishlistLocksOn", "GiftsDueAt", "ExchangeAt", "AwardsRevealAt", "GiftBudget",
                    "SecretSantaRules", "SecretSantaState")
                VALUES ('Old party', 'OP', 'Old', '2026-12-26 11:00Z', '2026-12-26 19:00Z', TRUE, '2026-12-01 12:00Z',
                    '2026-12-09 15:59Z', '2026-12-26 14:30Z', '2026-12-26 14:50Z', '2026-12-26 15:30Z', 'P1', ARRAY[]::text[], 'Drawn');
                INSERT INTO "Participants" ("Id", "Slug", "Tag", "TagKey", "FullName", "Color", "InviteToken", "CodeHash",
                    "Status", "InvitedAt", "SessionVersion", "IsHost", "LivesAtHouse")
                VALUES (1, 'andi', 'Andi', 'andi', 'Alpha Andi', '#ff4d5e', 't1', 'hash', 'Joined', now(), 0, TRUE, FALSE),
                       (2, 'bea', 'Bea', 'bea', 'Beta Bea', '#33d6f0', 't2', 'hash', 'Joined', now(), 0, FALSE, FALSE),
                       (3, 'cy', 'Cy', 'cy', 'Cy Cee', '#ffd23f', 't3', 'hash', 'Joined', now(), 0, FALSE, FALSE);
                INSERT INTO "Games" ("Id", "Slug", "Name", "StartsAt", "EndsAt", "Format", "FormatLabel", "AwardsPoints",
                    "Spot", "WhatYouNeed", "Rules", "Scoring")
                VALUES (1, 'snowball-toss', 'Snowball Toss', '2026-12-26 12:30Z', '2026-12-26 12:50Z', 'Solo', 'Solo', TRUE,
                           'Backyard', 'Nothing', ARRAY['Throw.'], '5/3/1'),
                       (2, 'frozen-charades', 'Frozen Charades', '2026-12-26 12:50Z', '2026-12-26 13:20Z', 'Teams', '2 teams', TRUE,
                           'Living room', '', ARRAY['Act.'], '5/3/1'),
                       (3, 'secret-santa-exchange', 'Secret Santa Exchange', '2026-12-26 14:50Z', '2026-12-26 15:30Z', 'Everyone',
                           'Everyone', FALSE, 'By the tree', 'Your gift', ARRAY[]::text[], 'No points');
                INSERT INTO "Teams" ("Id", "GameId", "Position", "Name") VALUES (1, 2, 1, 'Team Icicle'), (2, 2, 2, 'Team Sleet');
                INSERT INTO "TeamMembers" ("TeamId", "ParticipantId", "Position") VALUES (1, 1, 1), (1, 2, 2), (2, 3, 1);
                INSERT INTO "ScheduleItems" ("Id", "StartsAt", "Title", "Description", "Type", "GameId")
                VALUES (1, '2026-12-26 11:00Z', 'Doors open', 'Grab a drink.', 'Arrival', NULL),
                       (2, '2026-12-26 11:45Z', 'Potluck dinner', 'Eat.', 'Food', NULL),
                       (3, '2026-12-26 12:30Z', 'Snowball Toss', 'Paper snowballs.', 'Game', 1);
                INSERT INTO "GameResults" ("Id", "GameId", "RecordedAt") VALUES (7, 1, '2026-12-05 10:00Z');
                INSERT INTO "PodiumPlaces" ("Id", "GameResultId", "Place", "TeamName") VALUES (1, 7, 1, NULL), (2, 7, 2, NULL), (3, 7, 3, NULL);
                INSERT INTO "PodiumPlaceMembers" ("PodiumPlaceId", "ParticipantId", "Position") VALUES (1, 2, 1), (2, 3, 1), (3, 1, 1);
                INSERT INTO "PotluckSlots" ("Id", "Category", "Position", "ClaimedById", "Dish")
                VALUES ('6f1d7c55-0d61-4a8e-9a43-3c3b2c1a0001', 'Mains', 1, 1, 'Baked ham'),
                       ('6f1d7c55-0d61-4a8e-9a43-3c3b2c1a0002', 'Ice', 2, NULL, NULL);
                """);

            await db.GetService<IMigrator>().MigrateAsync();
        }

        await using var after = CreateDbContext();
        var events = await after.PartyEvents.Include(partyEvent => partyEvent.Teams).ThenInclude(team => team.Members)
            .OrderBy(partyEvent => partyEvent.StartOffsetMinutes).ThenBy(partyEvent => partyEvent.SortOrder).ToListAsync();

        Assert.Equal(["doors-open", "potluck-dinner", "snowball-toss", "frozen-charades", "secret-santa-exchange"],
            events.Select(partyEvent => partyEvent.Slug));
        var snowball = events.Single(partyEvent => partyEvent.Slug == "snowball-toss");
        Assert.Equal((1, EventType.Game, 90, 20, "Backyard", "Paper snowballs.", EventScoring.Podium, "Nothing"),
            (snowball.Id, snowball.Type, snowball.StartOffsetMinutes, snowball.DurationMinutes, snowball.Where, snowball.Agenda,
                snowball.Scoring, snowball.WhatToBring));
        var dinner = events.Single(partyEvent => partyEvent.Slug == "potluck-dinner");
        Assert.Equal((EventType.Meal, 45, 45, "Eat."), (dinner.Type, dinner.StartOffsetMinutes, dinner.DurationMinutes, dinner.Agenda));
        Assert.Equal(EventType.FreeTime, events[0].Type);
        Assert.Equal((EventType.GiftExchange, EventScoring.None),
            (events[^1].Type, events[^1].Scoring));
        var charades = events.Single(partyEvent => partyEvent.Slug == "frozen-charades");
        Assert.Equal((EventFormat.Teams, 2, 3), (charades.Format, charades.Teams.Count, charades.Teams.Sum(team => team.Members.Count)));

        var result = await after.EventResults.Include(existing => existing.Placements).ThenInclude(place => place.Members)
            .SingleAsync();
        Assert.Equal((7, snowball.Id, 3), (result.Id, result.EventId, result.Placements.Count));

        var seats = await after.PotluckSlots.OrderBy(seat => seat.Position).ToListAsync();
        Assert.Equal(("Mains", "Baked ham", 0, (int?)1, false), (seats[0].Category, seats[0].Label, seats[0].Price, seats[0].ClaimedById, seats[0].Waived));
        Assert.Equal((PotluckCategories.IceAndUtilities, "Ice", (int?)null), (seats[1].Category, seats[1].Label, seats[1].ClaimedById));

        var party = await after.PartyDetails.SingleAsync();
        Assert.Equal(ManilaTime.At(2026, 12, 9, 23, 59), party.SecretSantaDrawOn);
        Assert.Equal((SecretSantaState.Drawn, false, (DateTimeOffset?)null), (party.SecretSantaState, party.TabLocked, party.AutoDrawHandledFor));

        // New rows get fresh ids after the carried-over ones.
        after.PartyEvents.Add(new PartyEvent { Slug = "new-one", Title = "New one", Agenda = "" });
        await after.SaveChangesAsync();
        Assert.True((await after.PartyEvents.SingleAsync(partyEvent => partyEvent.Slug == "new-one")).Id > events.Max(partyEvent => partyEvent.Id));
    }
}
