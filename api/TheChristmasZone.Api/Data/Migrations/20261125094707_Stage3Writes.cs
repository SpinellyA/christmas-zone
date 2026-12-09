using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace TheChristmasZone.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class Stage3Writes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsHost",
                table: "Participants",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            // Databases made before this migration knew the Host only by the "Host" role label.
            // Carry that over to the new flag, so Andi stays the Host. New databases get it from ParticipantSeed.
            migrationBuilder.Sql("""UPDATE "Participants" SET "IsHost" = TRUE WHERE "Role" = 'Host';""");

            migrationBuilder.CreateTable(
                name: "Awards",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Position = table.Column<int>(type: "integer", nullable: false),
                    Name = table.Column<string>(type: "text", nullable: false),
                    Description = table.Column<string>(type: "text", nullable: false),
                    WinnerId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Awards", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Awards_Participants_WinnerId",
                        column: x => x.WinnerId,
                        principalTable: "Participants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "PotluckSlots",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Category = table.Column<string>(type: "text", nullable: false),
                    Position = table.Column<int>(type: "integer", nullable: false),
                    ClaimedById = table.Column<int>(type: "integer", nullable: true),
                    Dish = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PotluckSlots", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PotluckSlots_Participants_ClaimedById",
                        column: x => x.ClaimedById,
                        principalTable: "Participants",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "SongRequests",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Title = table.Column<string>(type: "text", nullable: false),
                    Artist = table.Column<string>(type: "text", nullable: false),
                    RequestedById = table.Column<int>(type: "integer", nullable: false),
                    RequestedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    IsPlayed = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SongRequests", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SongRequests_Participants_RequestedById",
                        column: x => x.RequestedById,
                        principalTable: "Participants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SongVotes",
                columns: table => new
                {
                    SongRequestId = table.Column<Guid>(type: "uuid", nullable: false),
                    ParticipantId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SongVotes", x => new { x.SongRequestId, x.ParticipantId });
                    table.ForeignKey(
                        name: "FK_SongVotes_Participants_ParticipantId",
                        column: x => x.ParticipantId,
                        principalTable: "Participants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_SongVotes_SongRequests_SongRequestId",
                        column: x => x.SongRequestId,
                        principalTable: "SongRequests",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Awards_WinnerId",
                table: "Awards",
                column: "WinnerId");

            migrationBuilder.CreateIndex(
                name: "IX_PotluckSlots_ClaimedById",
                table: "PotluckSlots",
                column: "ClaimedById");

            migrationBuilder.CreateIndex(
                name: "IX_SongRequests_RequestedById",
                table: "SongRequests",
                column: "RequestedById");

            migrationBuilder.CreateIndex(
                name: "IX_SongVotes_ParticipantId",
                table: "SongVotes",
                column: "ParticipantId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Awards");

            migrationBuilder.DropTable(
                name: "PotluckSlots");

            migrationBuilder.DropTable(
                name: "SongVotes");

            migrationBuilder.DropTable(
                name: "SongRequests");

            migrationBuilder.DropColumn(
                name: "IsHost",
                table: "Participants");
        }
    }
}
