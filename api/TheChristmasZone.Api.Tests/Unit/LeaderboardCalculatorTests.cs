using TheChristmasZone.Api.Features.Results;
using TheChristmasZone.Api.Features.Leaderboard;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>A port of the frontend's leaderboard.test.ts, so both sides agree on the rules.</summary>
public sealed class LeaderboardCalculatorTests
{
    private readonly List<ParticipantResponse> _everyone = SeedTestData.Everyone();

    private static LeaderboardEntryResponse EntryOf(IEnumerable<LeaderboardEntryResponse> board, string slug) =>
        board.Single(entry => entry.Participant.Slug == slug);

    private static PodiumPlaceResponse Place(int place, params string[] slugs) => new(place, slugs, null);

    [Fact]
    public void Seed_results_produce_the_leaderboard_from_the_vision_document()
    {
        var board = LeaderboardCalculator.Calculate(_everyone, SeedTestData.SeedPlacements());

        var rows = board.Select(entry => (entry.Rank, entry.Participant.Slug, entry.Points));
        Assert.Equal(
        [
            (1, "sam", 9),
            (2, "faye", 8),
            (2, "pia", 8),
            (4, "andi", 6),
            (4, "mika", 6),
            (6, "drew", 5),
            (6, "tala", 5),
            (8, "bea", 4),
            (8, "toni", 4),
            (8, "dex", 4),
            (11, "sky", 3),
            (12, "dana", 1)
        ], rows);
    }

    [Fact]
    public void Ties_share_a_rank_and_the_next_rank_skips()
    {
        PodiumPlaceResponse[] placements =
        [
            Place(1, "andi"), Place(2, "bea"), Place(3, "dana"),
            Place(1, "bea"), Place(2, "andi"), Place(3, "drew")
        ];

        var board = LeaderboardCalculator.Calculate(_everyone, placements);

        // Andi and Bea both have 8 points.
        Assert.Equal(1, EntryOf(board, "andi").Rank);
        Assert.Equal(1, EntryOf(board, "bea").Rank);
        Assert.Equal(3, EntryOf(board, "dana").Rank);
        Assert.Equal(3, EntryOf(board, "drew").Rank);
        Assert.Equal(5, EntryOf(board, "faye").Rank);
    }

    [Fact]
    public void Team_placement_gives_every_member_the_full_points()
    {
        PodiumPlaceResponse[] placements = [new(1, ["andi", "drew", "mika", "tala"], "Team Icicle")];

        var board = LeaderboardCalculator.Calculate(_everyone, placements);

        foreach (var slug in new[] { "andi", "drew", "mika", "tala" })
        {
            Assert.Equal(5, EntryOf(board, slug).Points);
            Assert.Equal(1, EntryOf(board, slug).GamesWon);
        }
        Assert.Equal(0, EntryOf(board, "bea").Points);
    }

    [Fact]
    public void Games_won_counts_first_places_only()
    {
        var board = LeaderboardCalculator.Calculate(_everyone, SeedTestData.SeedPlacements());

        Assert.Equal(1, EntryOf(board, "sam").GamesWon);
        Assert.Equal(0, EntryOf(board, "dex").GamesWon);
    }

    [Fact]
    public void With_no_results_everyone_is_tied_first_on_zero()
    {
        var board = LeaderboardCalculator.Calculate(_everyone, []);

        Assert.All(board, entry =>
        {
            Assert.Equal(1, entry.Rank);
            Assert.Equal(0, entry.Points);
        });
        Assert.Equal(_everyone.Count, board.Count);
    }

    [Fact]
    public void Unknown_participants_in_results_are_ignored()
    {
        PodiumPlaceResponse[] placements = [Place(1, "ghost"), Place(2, "sam")];

        var board = LeaderboardCalculator.Calculate(_everyone, placements);

        Assert.Equal(3, EntryOf(board, "sam").Points);
        Assert.DoesNotContain(board, entry => entry.Participant.Slug == "ghost");
    }

    [Fact]
    public void Equal_points_keep_guest_list_order()
    {
        var board = LeaderboardCalculator.Calculate(_everyone, []);

        Assert.Equal(_everyone.Select(person => person.Slug), board.Select(entry => entry.Participant.Slug));
    }
}
