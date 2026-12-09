using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TheChristmasZone.Api.Data.Migrations
{
    /// <summary>
    /// Databases seeded before this change have mock results stamped on the (future) party night, which outrank every
    /// real result and freeze the leaderboard's "Last updated". The API only ever stamps results with its own clock,
    /// so a time in the future can only be a seeded one: bring those back to now, the way the seed does today
    /// (see <c>GameResultSeed.RecordedAtFor</c>). Nothing to undo: the old times were never real.
    /// </summary>
    public partial class StampSeededResultsNoLaterThanNow : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""UPDATE "GameResults" SET "RecordedAt" = now() WHERE "RecordedAt" > now();""");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
        }
    }
}
