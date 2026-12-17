using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TheChristmasZone.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class SantaSwaps : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SantaSwapRequests",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    SenderId = table.Column<int>(type: "integer", nullable: false),
                    RecipientId = table.Column<int>(type: "integer", nullable: false),
                    Status = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SantaSwapRequests", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SantaSwapRequests_Participants_RecipientId",
                        column: x => x.RecipientId,
                        principalTable: "Participants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_SantaSwapRequests_Participants_SenderId",
                        column: x => x.SenderId,
                        principalTable: "Participants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_SantaSwapRequests_RecipientId",
                table: "SantaSwapRequests",
                column: "RecipientId");

            migrationBuilder.CreateIndex(
                name: "IX_SantaSwapRequests_SenderId",
                table: "SantaSwapRequests",
                column: "SenderId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SantaSwapRequests");
        }
    }
}
