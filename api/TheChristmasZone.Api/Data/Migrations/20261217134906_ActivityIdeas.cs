using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TheChristmasZone.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class ActivityIdeas : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ActivityIdeas",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Title = table.Column<string>(type: "text", nullable: false),
                    Kind = table.Column<string>(type: "text", nullable: false),
                    Details = table.Column<string>(type: "text", nullable: false),
                    SuggestedById = table.Column<int>(type: "integer", nullable: false),
                    SuggestedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ActivityIdeas", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ActivityIdeas_Participants_SuggestedById",
                        column: x => x.SuggestedById,
                        principalTable: "Participants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ActivityIdeaVotes",
                columns: table => new
                {
                    ActivityIdeaId = table.Column<Guid>(type: "uuid", nullable: false),
                    ParticipantId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ActivityIdeaVotes", x => new { x.ActivityIdeaId, x.ParticipantId });
                    table.ForeignKey(
                        name: "FK_ActivityIdeaVotes_ActivityIdeas_ActivityIdeaId",
                        column: x => x.ActivityIdeaId,
                        principalTable: "ActivityIdeas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ActivityIdeaVotes_Participants_ParticipantId",
                        column: x => x.ParticipantId,
                        principalTable: "Participants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ActivityIdeas_SuggestedById",
                table: "ActivityIdeas",
                column: "SuggestedById");

            migrationBuilder.CreateIndex(
                name: "IX_ActivityIdeaVotes_ParticipantId",
                table: "ActivityIdeaVotes",
                column: "ParticipantId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ActivityIdeaVotes");

            migrationBuilder.DropTable(
                name: "ActivityIdeas");
        }
    }
}
