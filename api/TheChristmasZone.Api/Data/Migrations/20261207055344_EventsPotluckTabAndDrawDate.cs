using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace TheChristmasZone.Api.Data.Migrations
{
    /// <summary>
    /// Events replace games and the schedule; potluck seats get prices; The Tab; the Secret Santa draw date replaces the
    /// wishlist-lock date. Existing data is carried over (hand-edited after scaffolding):
    /// <list type="bullet">
    /// <item>Every game becomes an event with the same id and slug (so its teams and results stay attached): its times
    /// become minutes after the party start (clamped into the party), its spot "where", its schedule row's description the
    /// agenda, "what you need" "what to bring". Point-scoring games are Game/Podium; the gift exchange is GiftExchange;
    /// anything else FreeTime.</item>
    /// <item>Schedule rows without a game become events too (Food → Meal, Ceremony → Toast, Arrival → FreeTime), lasting
    /// until the next row (30 minutes for the last). Rows that pointed at a game are folded into that game's event.</item>
    /// <item>Results keep their ids, podiums and times. Teams keep their members.</item>
    /// <item>Potluck: a seat's dish becomes its label (the category if it had none), prices start at 0, nothing is waived,
    /// "Ice" becomes "Ice &amp; Utilities".</item>
    /// <item>The draw date becomes the old wishlist-lock date (the moment wishlists locked), and that column goes.</item>
    /// </list>
    /// </summary>
    public partial class EventsPotluckTabAndDrawDate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_PodiumPlaces_GameResults_GameResultId",
                table: "PodiumPlaces");

            migrationBuilder.DropForeignKey(
                name: "FK_Teams_Games_GameId",
                table: "Teams");

            // --- Potluck: prices, labels, openers, waivers ---------------------------------------------------------
            migrationBuilder.AddColumn<string>(
                name: "Label",
                table: "PotluckSlots",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<int>(
                name: "OpenedById",
                table: "PotluckSlots",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Price",
                table: "PotluckSlots",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<bool>(
                name: "Waived",
                table: "PotluckSlots",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.Sql("""
                UPDATE "PotluckSlots" SET "Label" = COALESCE(NULLIF(btrim("Dish"), ''), "Category");
                UPDATE "PotluckSlots" SET "Category" = 'Ice & Utilities' WHERE "Category" = 'Ice';
                """);

            migrationBuilder.DropColumn(
                name: "Dish",
                table: "PotluckSlots");

            // --- Party: the draw date replaces the wishlist-lock date; the automatic schedule; the tab lock --------
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "AutoDrawHandledFor",
                table: "PartyDetails",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "AutoRevealHandledFor",
                table: "PartyDetails",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "TabLocked",
                table: "PartyDetails",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.Sql("""UPDATE "PartyDetails" SET "SecretSantaDrawOn" = "WishlistLocksOn";""");

            migrationBuilder.DropColumn(
                name: "WishlistLocksOn",
                table: "PartyDetails");

            // --- Events, from the games and the schedule ---------------------------------------------------------
            migrationBuilder.CreateTable(
                name: "PartyEvents",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Slug = table.Column<string>(type: "text", nullable: false),
                    Title = table.Column<string>(type: "text", nullable: false),
                    Type = table.Column<string>(type: "text", nullable: false),
                    StartOffsetMinutes = table.Column<int>(type: "integer", nullable: false),
                    DurationMinutes = table.Column<int>(type: "integer", nullable: false),
                    Where = table.Column<string>(type: "text", nullable: true),
                    HostId = table.Column<int>(type: "integer", nullable: true),
                    Agenda = table.Column<string>(type: "text", nullable: false),
                    Rules = table.Column<List<string>>(type: "text[]", nullable: false),
                    Format = table.Column<string>(type: "text", nullable: false),
                    Scoring = table.Column<string>(type: "text", nullable: false),
                    WhatToBring = table.Column<string>(type: "text", nullable: true),
                    SortOrder = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PartyEvents", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PartyEvents_Participants_HostId",
                        column: x => x.HostId,
                        principalTable: "Participants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.Sql("""
                -- Games keep their ids, so their teams and results stay attached.
                INSERT INTO "PartyEvents" ("Id", "Slug", "Title", "Type", "StartOffsetMinutes", "DurationMinutes", "Where",
                    "HostId", "Agenda", "Rules", "Format", "Scoring", "WhatToBring", "SortOrder")
                SELECT g."Id", g."Slug", g."Name",
                    CASE WHEN g."AwardsPoints" THEN 'Game'
                         WHEN g."Slug" LIKE '%santa%' OR lower(g."Name") LIKE '%exchange%' THEN 'GiftExchange'
                         ELSE 'FreeTime' END,
                    LEAST(GREATEST(ROUND(EXTRACT(EPOCH FROM (g."StartsAt" - p."StartsAt")) / 60)::int, 0),
                          GREATEST(FLOOR(EXTRACT(EPOCH FROM (p."EndsAt" - p."StartsAt")) / 60)::int - 1, 0)),
                    LEAST(GREATEST(ROUND(EXTRACT(EPOCH FROM (g."EndsAt" - g."StartsAt")) / 60)::int, 1), 720),
                    NULLIF(btrim(g."Spot"), ''),
                    NULL,
                    COALESCE((SELECT s."Description" FROM "ScheduleItems" s WHERE s."GameId" = g."Id"
                              ORDER BY s."StartsAt" LIMIT 1), ''),
                    g."Rules",
                    g."Format",
                    CASE WHEN g."AwardsPoints" THEN 'Podium' ELSE 'None' END,
                    NULLIF(btrim(g."WhatYouNeed"), ''),
                    0
                FROM "Games" g
                CROSS JOIN (SELECT "StartsAt", "EndsAt" FROM "PartyDetails" ORDER BY "Id" LIMIT 1) p;

                -- Schedule rows that weren't about a game become events of their own, lasting until the next row.
                WITH timeline AS (
                    SELECT s.*, LEAD(s."StartsAt") OVER (ORDER BY s."StartsAt", s."Id") AS "NextAt"
                    FROM "ScheduleItems" s
                ),
                fresh AS (
                    SELECT t.*,
                        (SELECT COALESCE(MAX("Id"), 0) FROM "Games")
                            + ROW_NUMBER() OVER (ORDER BY t."StartsAt", t."Id") AS "NewId",
                        COALESCE(NULLIF(btrim(regexp_replace(lower(t."Title"), '[^a-z0-9]+', '-', 'g'), '-'), ''), 'event') AS "BaseSlug"
                    FROM timeline t
                    WHERE t."GameId" IS NULL
                ),
                slugged AS (
                    SELECT r.*,
                        CASE WHEN EXISTS (SELECT 1 FROM "Games" g WHERE g."Slug" = r."BaseSlug")
                                  OR COUNT(*) OVER (PARTITION BY r."BaseSlug") > 1
                                  OR r."BaseSlug" = 'order'
                             THEN r."BaseSlug" || '-' || r."NewId"
                             ELSE r."BaseSlug" END AS "Slug2"
                    FROM fresh r
                )
                INSERT INTO "PartyEvents" ("Id", "Slug", "Title", "Type", "StartOffsetMinutes", "DurationMinutes", "Where",
                    "HostId", "Agenda", "Rules", "Format", "Scoring", "WhatToBring", "SortOrder")
                SELECT x."NewId", x."Slug2", x."Title",
                    CASE x."Type" WHEN 'Food' THEN 'Meal' WHEN 'Ceremony' THEN 'Toast' WHEN 'Game' THEN 'Game' ELSE 'FreeTime' END,
                    LEAST(GREATEST(ROUND(EXTRACT(EPOCH FROM (x."StartsAt" - p."StartsAt")) / 60)::int, 0),
                          GREATEST(FLOOR(EXTRACT(EPOCH FROM (p."EndsAt" - p."StartsAt")) / 60)::int - 1, 0)),
                    LEAST(GREATEST(COALESCE(ROUND(EXTRACT(EPOCH FROM (x."NextAt" - x."StartsAt")) / 60)::int, 30), 1), 720),
                    NULL, NULL, x."Description", ARRAY[]::text[], 'Everyone', 'None', NULL, 0
                FROM slugged x
                CROSS JOIN (SELECT "StartsAt", "EndsAt" FROM "PartyDetails" ORDER BY "Id" LIMIT 1) p;

                -- Ties at the same minute keep the old order.
                UPDATE "PartyEvents" e SET "SortOrder" = o."Position"
                FROM (SELECT "Id", ROW_NUMBER() OVER (ORDER BY "StartOffsetMinutes", "Id") AS "Position" FROM "PartyEvents") o
                WHERE e."Id" = o."Id";

                SELECT setval(pg_get_serial_sequence('"PartyEvents"', 'Id'),
                    GREATEST((SELECT COALESCE(MAX("Id"), 0) FROM "PartyEvents"), 1),
                    (SELECT COUNT(*) > 0 FROM "PartyEvents"));
                """);

            migrationBuilder.CreateIndex(
                name: "IX_PartyEvents_HostId",
                table: "PartyEvents",
                column: "HostId");

            migrationBuilder.CreateIndex(
                name: "IX_PartyEvents_Slug",
                table: "PartyEvents",
                column: "Slug",
                unique: true);

            migrationBuilder.RenameColumn(
                name: "GameId",
                table: "Teams",
                newName: "EventId");

            migrationBuilder.RenameIndex(
                name: "IX_Teams_GameId",
                table: "Teams",
                newName: "IX_Teams_EventId");

            // --- Results, now per event (same ids) ---------------------------------------------------------------
            migrationBuilder.CreateTable(
                name: "EventResults",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    EventId = table.Column<int>(type: "integer", nullable: false),
                    RecordedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EventResults", x => x.Id);
                    table.ForeignKey(
                        name: "FK_EventResults_PartyEvents_EventId",
                        column: x => x.EventId,
                        principalTable: "PartyEvents",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.Sql("""
                INSERT INTO "EventResults" ("Id", "EventId", "RecordedAt")
                SELECT r."Id", r."GameId", r."RecordedAt"
                FROM "GameResults" r
                WHERE EXISTS (SELECT 1 FROM "PartyEvents" e WHERE e."Id" = r."GameId");

                DELETE FROM "PodiumPlaces" pp WHERE NOT EXISTS (SELECT 1 FROM "EventResults" r WHERE r."Id" = pp."GameResultId");

                SELECT setval(pg_get_serial_sequence('"EventResults"', 'Id'),
                    GREATEST((SELECT COALESCE(MAX("Id"), 0) FROM "EventResults"), 1),
                    (SELECT COUNT(*) > 0 FROM "EventResults"));
                """);

            migrationBuilder.CreateIndex(
                name: "IX_EventResults_EventId",
                table: "EventResults",
                column: "EventId",
                unique: true);

            migrationBuilder.RenameColumn(
                name: "GameResultId",
                table: "PodiumPlaces",
                newName: "EventResultId");

            migrationBuilder.RenameIndex(
                name: "IX_PodiumPlaces_GameResultId",
                table: "PodiumPlaces",
                newName: "IX_PodiumPlaces_EventResultId");

            // --- The old tables go ------------------------------------------------------------------------------
            migrationBuilder.DropTable(
                name: "GameResults");

            migrationBuilder.DropTable(
                name: "ScheduleItems");

            migrationBuilder.DropTable(
                name: "Games");

            // --- New: The Tab and brackets --------------------------------------------------------------------
            migrationBuilder.CreateTable(
                name: "TabEntries",
                columns: table => new
                {
                    ParticipantId = table.Column<int>(type: "integer", nullable: false),
                    TankAmount = table.Column<int>(type: "integer", nullable: true),
                    AgreedNet = table.Column<int>(type: "integer", nullable: true),
                    IsPaid = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TabEntries", x => x.ParticipantId);
                    table.ForeignKey(
                        name: "FK_TabEntries_Participants_ParticipantId",
                        column: x => x.ParticipantId,
                        principalTable: "Participants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "BracketEntrants",
                columns: table => new
                {
                    EventId = table.Column<int>(type: "integer", nullable: false),
                    Seed = table.Column<int>(type: "integer", nullable: false),
                    ParticipantId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BracketEntrants", x => new { x.EventId, x.Seed });
                    table.ForeignKey(
                        name: "FK_BracketEntrants_Participants_ParticipantId",
                        column: x => x.ParticipantId,
                        principalTable: "Participants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_BracketEntrants_PartyEvents_EventId",
                        column: x => x.EventId,
                        principalTable: "PartyEvents",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "BracketMatchWinners",
                columns: table => new
                {
                    EventId = table.Column<int>(type: "integer", nullable: false),
                    MatchId = table.Column<string>(type: "character varying(12)", maxLength: 12, nullable: false),
                    WinnerId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BracketMatchWinners", x => new { x.EventId, x.MatchId });
                    table.ForeignKey(
                        name: "FK_BracketMatchWinners_Participants_WinnerId",
                        column: x => x.WinnerId,
                        principalTable: "Participants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_BracketMatchWinners_PartyEvents_EventId",
                        column: x => x.EventId,
                        principalTable: "PartyEvents",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_PotluckSlots_OpenedById",
                table: "PotluckSlots",
                column: "OpenedById");

            migrationBuilder.CreateIndex(
                name: "IX_BracketEntrants_EventId_ParticipantId",
                table: "BracketEntrants",
                columns: new[] { "EventId", "ParticipantId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_BracketEntrants_ParticipantId",
                table: "BracketEntrants",
                column: "ParticipantId");

            migrationBuilder.CreateIndex(
                name: "IX_BracketMatchWinners_WinnerId",
                table: "BracketMatchWinners",
                column: "WinnerId");

            // --- Foreign keys, now that the data is in place ----------------------------------------------------
            migrationBuilder.AddForeignKey(
                name: "FK_PodiumPlaces_EventResults_EventResultId",
                table: "PodiumPlaces",
                column: "EventResultId",
                principalTable: "EventResults",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_PotluckSlots_Participants_OpenedById",
                table: "PotluckSlots",
                column: "OpenedById",
                principalTable: "Participants",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Teams_PartyEvents_EventId",
                table: "Teams",
                column: "EventId",
                principalTable: "PartyEvents",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Events, prices and the tab have no place in the old tables, so there's no way back with the data.
            throw new NotSupportedException(
                "EventsPotluckTabAndDrawDate can't be undone. For a fresh development database: docker compose down -v.");
        }
    }
}
