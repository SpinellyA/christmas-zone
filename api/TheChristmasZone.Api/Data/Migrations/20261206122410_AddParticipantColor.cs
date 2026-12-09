using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TheChristmasZone.Api.Data.Migrations
{
    /// <summary>
    /// Everyone gets a glow colour. People already on the guest list are given palette colours in invite order (by id),
    /// in the same hand-out order new invites use (<c>GlowPalette.AssignmentOrder</c>), so the first sixteen all differ;
    /// after that the palette goes round again. The list is copied here rather than read from the code, so this
    /// migration does the same thing even if the palette changes later.
    /// </summary>
    public partial class AddParticipantColor : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Color",
                table: "Participants",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.Sql("""
                UPDATE "Participants" AS person
                SET "Color" = palette.color
                FROM (
                    SELECT "Id", (row_number() OVER (ORDER BY "Id") - 1) % 16 AS turn
                    FROM "Participants"
                ) AS ordered
                JOIN (VALUES
                    (0, '#ff4d5e'), (1, '#4be36b'), (2, '#a066ff'), (3, '#ff9ebf'),
                    (4, '#c8f53b'), (5, '#6f72ff'), (6, '#ff5c8f'), (7, '#ffd23f'),
                    (8, '#4c9bff'), (9, '#ff52c8'), (10, '#ff7a33'), (11, '#33d6f0'),
                    (12, '#d65cff'), (13, '#ff8a70'), (14, '#2de3b5'), (15, '#b7a6ff')
                ) AS palette(turn, color) ON palette.turn = ordered.turn
                WHERE person."Id" = ordered."Id";
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Color",
                table: "Participants");
        }
    }
}
