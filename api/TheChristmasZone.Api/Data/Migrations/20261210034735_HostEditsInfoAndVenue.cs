using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TheChristmasZone.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class HostEditsInfoAndVenue : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Arrival",
                table: "Venues");

            migrationBuilder.DropColumn(
                name: "Commute",
                table: "Venues");

            migrationBuilder.DropColumn(
                name: "GoingHome",
                table: "Venues");

            migrationBuilder.DropColumn(
                name: "NeedARide",
                table: "Venues");

            migrationBuilder.DropColumn(
                name: "Parking",
                table: "Venues");

            migrationBuilder.DropColumn(
                name: "RideHailing",
                table: "Venues");

            migrationBuilder.DropColumn(
                name: "Icon",
                table: "InfoSections");

            migrationBuilder.AddColumn<string>(
                name: "HouseMapUrl",
                table: "Venues",
                type: "text",
                nullable: true);

            // The Info page and the "Budget is..." rule held placeholder text. The Host now writes the Info page in
            // Admin, and the rules list shows the real budget by itself.
            migrationBuilder.Sql("""
                DELETE FROM "InfoSections";
                DELETE FROM "FaqItems";
                UPDATE "PartyDetails" SET "SecretSantaRules" =
                    array_remove("SecretSantaRules", 'Budget is ₱1,000 (placeholder). Thoughtful beats expensive.');
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "HouseMapUrl",
                table: "Venues");

            migrationBuilder.AddColumn<string>(
                name: "Arrival",
                table: "Venues",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Commute",
                table: "Venues",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "GoingHome",
                table: "Venues",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "NeedARide",
                table: "Venues",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Parking",
                table: "Venues",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "RideHailing",
                table: "Venues",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Icon",
                table: "InfoSections",
                type: "text",
                nullable: false,
                defaultValue: "");
        }
    }
}
