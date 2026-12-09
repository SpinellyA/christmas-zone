using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TheChristmasZone.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddParticipantPinHash : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PinHash",
                table: "Participants",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PinHash",
                table: "Participants");
        }
    }
}
