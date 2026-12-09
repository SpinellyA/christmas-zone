using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TheChristmasZone.Api.Data.Migrations
{
    /// <summary>
    /// The invite system (2026-12-06). Profiles become tag + full name + photo, people sign in with tag + 6-digit code,
    /// and the guest list starts empty.
    ///
    /// <para>
    /// Before the tables change, it removes the twelve mock people and everything that pointed at them (results,
    /// teams, news, Secret Santa pairs, wishlists, song requests and hearts, potluck claims, award winners), and sets
    /// the Secret Santa back to "not drawn". What isn't about people stays: the party, venue, info, FAQ, games,
    /// schedule, potluck seats (now open) and award categories. So an existing development database ends up the same
    /// as a fresh one. On the next start the API creates the Host from the "Host" settings.
    /// </para>
    /// <para>Down puts the old columns back but can't bring the mock people back: reset the database for that.</para>
    /// </summary>
    public partial class InvitesAndProfiles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Awards keep their categories, but lose their winners: the winner becomes optional first,
            // otherwise deleting the people would delete the awards with them.
            migrationBuilder.DropForeignKey(
                name: "FK_Awards_Participants_WinnerId",
                table: "Awards");

            migrationBuilder.AlterColumn<int>(
                name: "WinnerId",
                table: "Awards",
                type: "integer",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AlterColumn<string>(
                name: "Description",
                table: "Awards",
                type: "text",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "text");

            // The mock people go, and everything that pointed at them.
            migrationBuilder.Sql("""
                UPDATE "Awards" SET "WinnerId" = NULL, "Description" = NULL;
                UPDATE "PotluckSlots" SET "ClaimedById" = NULL, "Dish" = NULL;
                DELETE FROM "SongVotes";
                DELETE FROM "SongRequests";
                DELETE FROM "WishlistItems";
                DELETE FROM "SantaPairings";
                DELETE FROM "PodiumPlaceMembers";
                DELETE FROM "PodiumPlaces";
                DELETE FROM "GameResults";
                DELETE FROM "TeamMembers";
                DELETE FROM "Teams";
                DELETE FROM "Announcements";
                DELETE FROM "Participants";
                UPDATE "PartyDetails" SET "SecretSantaState" = 'NotDrawn';
                """);

            migrationBuilder.AddForeignKey(
                name: "FK_Awards_Participants_WinnerId",
                table: "Awards",
                column: "WinnerId",
                principalTable: "Participants",
                principalColumn: "Id");

            // The old profile and sign-in columns.
            migrationBuilder.DropIndex(
                name: "IX_Participants_Token",
                table: "Participants");

            foreach (var oldColumn in new[] { "Order", "Name", "ShortName", "Nickname", "Role", "Bio", "FunFact", "Token", "PinHash" })
            {
                migrationBuilder.DropColumn(name: oldColumn, table: "Participants");
            }

            // The new ones. The table is empty now, so none of them needs a default.
            migrationBuilder.AddColumn<string>(
                name: "Tag",
                table: "Participants",
                type: "text",
                nullable: false);

            migrationBuilder.AddColumn<string>(
                name: "TagKey",
                table: "Participants",
                type: "text",
                nullable: false);

            migrationBuilder.AddColumn<string>(
                name: "FullName",
                table: "Participants",
                type: "text",
                nullable: false);

            migrationBuilder.AddColumn<string>(
                name: "InviteToken",
                table: "Participants",
                type: "text",
                nullable: false);

            migrationBuilder.AddColumn<string>(
                name: "CodeHash",
                table: "Participants",
                type: "text",
                nullable: false);

            migrationBuilder.AddColumn<string>(
                name: "Status",
                table: "Participants",
                type: "text",
                nullable: false);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "InvitedAt",
                table: "Participants",
                type: "timestamp with time zone",
                nullable: false);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "JoinedAt",
                table: "Participants",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Participants_TagKey",
                table: "Participants",
                column: "TagKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Participants_InviteToken",
                table: "Participants",
                column: "InviteToken",
                unique: true);

            migrationBuilder.CreateTable(
                name: "ParticipantPhotos",
                columns: table => new
                {
                    ParticipantId = table.Column<int>(type: "integer", nullable: false),
                    Bytes = table.Column<byte[]>(type: "bytea", nullable: false),
                    ContentType = table.Column<string>(type: "text", nullable: false),
                    Hash = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ParticipantPhotos", x => x.ParticipantId);
                    table.ForeignKey(
                        name: "FK_ParticipantPhotos_Participants_ParticipantId",
                        column: x => x.ParticipantId,
                        principalTable: "Participants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // The old columns can't be filled from the new ones, so the people go (again).
            migrationBuilder.Sql("""
                UPDATE "Awards" SET "WinnerId" = NULL;
                UPDATE "PotluckSlots" SET "ClaimedById" = NULL, "Dish" = NULL;
                DELETE FROM "SongVotes";
                DELETE FROM "SongRequests";
                DELETE FROM "WishlistItems";
                DELETE FROM "SantaPairings";
                DELETE FROM "PodiumPlaceMembers";
                DELETE FROM "PodiumPlaces";
                DELETE FROM "GameResults";
                DELETE FROM "TeamMembers";
                DELETE FROM "Teams";
                DELETE FROM "Announcements";
                DELETE FROM "Awards";
                DELETE FROM "Participants";
                """);

            migrationBuilder.DropTable(name: "ParticipantPhotos");

            migrationBuilder.DropIndex(name: "IX_Participants_InviteToken", table: "Participants");
            migrationBuilder.DropIndex(name: "IX_Participants_TagKey", table: "Participants");

            foreach (var newColumn in new[] { "Tag", "TagKey", "FullName", "InviteToken", "CodeHash", "Status", "InvitedAt", "JoinedAt" })
            {
                migrationBuilder.DropColumn(name: newColumn, table: "Participants");
            }

            migrationBuilder.AddColumn<int>(name: "Order", table: "Participants", type: "integer", nullable: false);
            foreach (var oldColumn in new[] { "Name", "ShortName", "Nickname", "Role", "Bio", "FunFact", "Token" })
            {
                migrationBuilder.AddColumn<string>(name: oldColumn, table: "Participants", type: "text", nullable: false);
            }

            migrationBuilder.AddColumn<string>(name: "PinHash", table: "Participants", type: "text", nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Participants_Token",
                table: "Participants",
                column: "Token",
                unique: true);

            migrationBuilder.DropForeignKey(name: "FK_Awards_Participants_WinnerId", table: "Awards");

            migrationBuilder.AlterColumn<int>(
                name: "WinnerId",
                table: "Awards",
                type: "integer",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "Description",
                table: "Awards",
                type: "text",
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "text",
                oldNullable: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Awards_Participants_WinnerId",
                table: "Awards",
                column: "WinnerId",
                principalTable: "Participants",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
