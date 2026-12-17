using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TheChristmasZone.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AnonymousSongsAndIdeas : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsAnonymous",
                table: "SongRequests",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsAnonymous",
                table: "ActivityIdeas",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsAnonymous",
                table: "SongRequests");

            migrationBuilder.DropColumn(
                name: "IsAnonymous",
                table: "ActivityIdeas");
        }
    }
}
