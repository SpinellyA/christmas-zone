using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TheChristmasZone.Api.Data.Migrations
{
    /// <summary>
    /// Friend locations: each person's exact home pin (private; only the Host's Admin routes send it) and whether they
    /// live at the TCZ House. Everyone already on the list starts unplaced: no pin, not at the House.
    /// </summary>
    public partial class AddFriendLocations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<double>(
                name: "HomeLat",
                table: "Participants",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "HomeLng",
                table: "Participants",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "LivesAtHouse",
                table: "Participants",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "HomeLat",
                table: "Participants");

            migrationBuilder.DropColumn(
                name: "HomeLng",
                table: "Participants");

            migrationBuilder.DropColumn(
                name: "LivesAtHouse",
                table: "Participants");
        }
    }
}
