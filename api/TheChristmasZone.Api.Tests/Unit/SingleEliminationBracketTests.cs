using TheChristmasZone.Api.Features.Brackets;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>Seeding with byes, advancing winners, undoing, and the podium a finished bracket earns.</summary>
public sealed class SingleEliminationBracketTests
{
    private static readonly Dictionary<string, string> NoWinners = [];

    private static BracketMatchResponse Match(BracketResponse bracket, string id) => bracket.AllMatches().Single(match => match.Id == id);

    [Theory]
    [InlineData(2, 2)]
    [InlineData(3, 4)]
    [InlineData(5, 8)]
    [InlineData(8, 8)]
    [InlineData(9, 16)]
    public void The_bracket_is_the_entrants_rounded_up_to_a_power_of_two(int entrants, int size)
    {
        Assert.Equal(size, SingleEliminationBracket.SizeFor(entrants));
    }

    [Fact]
    public void The_top_seed_meets_the_bottom_one_in_the_usual_layout()
    {
        Assert.Equal([1, 4, 2, 3], SingleEliminationBracket.SeedLayout(4));
        Assert.Equal([1, 8, 4, 5, 2, 7, 3, 6], SingleEliminationBracket.SeedLayout(8));
    }

    [Fact]
    public void Seeding_is_random_but_the_same_seed_gives_the_same_order()
    {
        string[] people = ["andi", "bea", "cy", "dex", "eve"];

        var first = SingleEliminationBracket.Seed(people, new Random(7));
        var again = SingleEliminationBracket.Seed(people, new Random(7));

        Assert.Equal(first, again);
        Assert.Equal(people.Order(), first.Order());
    }

    [Fact]
    public void Five_entrants_fill_eight_slots_with_byes_for_the_top_three_seeds()
    {
        var bracket = SingleEliminationBracket.Build(["s1", "s2", "s3", "s4", "s5"], NoWinners);

        Assert.Equal(8, bracket.Size);
        Assert.Equal(["Quarter-finals", "Semi-finals", "Final"], bracket.Rounds.Select(round => round.Name));
        // r1: 1 v (8), 4 v 5, 2 v (7), 3 v (6)
        Assert.Equal((BracketMatchStatus.Bye, "s1"), (Match(bracket, "r1m1").Status, Match(bracket, "r1m1").WinnerSlug));
        Assert.Equal((BracketMatchStatus.Ready, "s4", "s5"),
            (Match(bracket, "r1m2").Status, Match(bracket, "r1m2").PlayerASlug, Match(bracket, "r1m2").PlayerBSlug));
        Assert.Equal(BracketMatchStatus.Bye, Match(bracket, "r1m3").Status);
        Assert.Equal(BracketMatchStatus.Bye, Match(bracket, "r1m4").Status);
        // Byes move on by themselves: s2 meets s3 in the semis straight away; s1 waits for the 4 v 5 winner.
        Assert.Equal((BracketMatchStatus.Ready, "s2", "s3"),
            (Match(bracket, "r2m2").Status, Match(bracket, "r2m2").PlayerASlug, Match(bracket, "r2m2").PlayerBSlug));
        Assert.Equal((BracketMatchStatus.Waiting, "s1", null),
            (Match(bracket, "r2m1").Status, Match(bracket, "r2m1").PlayerASlug, Match(bracket, "r2m1").PlayerBSlug));
    }

    [Fact]
    public void A_winner_moves_on_to_the_next_round()
    {
        var winners = SingleEliminationBracket.WithWinner(["s1", "s2", "s3", "s4"], NoWinners, "r1m2", "s3");
        var bracket = SingleEliminationBracket.Build(["s1", "s2", "s3", "s4"], winners);

        Assert.Equal(BracketMatchStatus.Decided, Match(bracket, "r1m2").Status);
        Assert.Equal((null, "s3"), (Match(bracket, "r2m1").PlayerASlug, Match(bracket, "r2m1").PlayerBSlug));
    }

    [Fact]
    public void Only_a_ready_match_takes_a_winner_and_only_one_of_its_players()
    {
        var bracket = SingleEliminationBracket.Build(["s1", "s2", "s3"], NoWinners);

        Assert.Equal(SingleEliminationBracket.MatchIsBye, SingleEliminationBracket.ProblemWithWinner(bracket, "r1m1", "s1"));
        Assert.Equal(SingleEliminationBracket.MatchIsWaiting, SingleEliminationBracket.ProblemWithWinner(bracket, "r2m1", "s1"));
        Assert.Equal(SingleEliminationBracket.WinnerNotInMatch, SingleEliminationBracket.ProblemWithWinner(bracket, "r1m2", "s1"));
        Assert.Equal(SingleEliminationBracket.NoSuchMatch, SingleEliminationBracket.ProblemWithWinner(bracket, "r9m9", "s1"));
        Assert.Null(SingleEliminationBracket.ProblemWithWinner(bracket, "r1m2", "s3"));
    }

    [Fact]
    public void Undoing_or_changing_a_match_clears_every_later_match_on_its_path()
    {
        string[] seeds = ["s1", "s2", "s3", "s4"];
        var winners = SingleEliminationBracket.WithWinner(seeds, NoWinners, "r1m1", "s1");
        winners = SingleEliminationBracket.WithWinner(seeds, winners, "r1m2", "s2");
        winners = SingleEliminationBracket.WithWinner(seeds, winners, "r2m1", "s1");
        Assert.Equal("s1", SingleEliminationBracket.Build(seeds, winners).ChampionSlug);

        var changed = SingleEliminationBracket.WithWinner(seeds, winners, "r1m1", "s4");
        var undone = SingleEliminationBracket.WithWinner(seeds, winners, "r1m2", null);

        Assert.Equal(new Dictionary<string, string> { ["r1m1"] = "s4", ["r1m2"] = "s2" }, changed);
        Assert.Equal(new Dictionary<string, string> { ["r1m1"] = "s1" }, undone);
        Assert.Equal(["r2m2", "r3m1"], SingleEliminationBracket.PathAfter("r1m3", 3));
    }

    [Fact]
    public void Recording_the_same_winner_again_keeps_the_later_matches()
    {
        string[] seeds = ["s1", "s2", "s3", "s4"];
        var winners = SingleEliminationBracket.WithWinner(seeds, NoWinners, "r1m1", "s1");
        winners = SingleEliminationBracket.WithWinner(seeds, winners, "r1m2", "s2");
        winners = SingleEliminationBracket.WithWinner(seeds, winners, "r2m1", "s2");

        var again = SingleEliminationBracket.WithWinner(seeds, winners, "r1m1", "s1");

        Assert.Equal(winners, again);
    }

    [Fact]
    public void The_final_gives_the_podium_with_both_semi_final_losers_sharing_third()
    {
        string[] seeds = ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"];
        var winners = new Dictionary<string, string>();
        foreach (var (match, winner) in new[]
                 {
                     ("r1m1", "s1"), ("r1m2", "s5"), ("r1m3", "s2"), ("r1m4", "s3"),
                     ("r2m1", "s1"), ("r2m2", "s3"), ("r3m1", "s3")
                 })
        {
            Assert.Null(SingleEliminationBracket.PodiumOf(SingleEliminationBracket.Build(seeds, winners)));
            winners = SingleEliminationBracket.WithWinner(seeds, winners, match, winner);
        }

        var podium = SingleEliminationBracket.PodiumOf(SingleEliminationBracket.Build(seeds, winners));

        Assert.NotNull(podium);
        Assert.Equal(("s3", "s1"), (podium.ChampionSlug, podium.RunnerUpSlug));
        Assert.Equal(["s5", "s2"], podium.SharedThirdSlugs);
    }

    [Fact]
    public void A_semi_final_that_was_a_bye_has_no_third_place_and_two_people_have_no_third_at_all()
    {
        var three = SingleEliminationBracket.WithWinner(["s1", "s2", "s3"], NoWinners, "r1m2", "s2");
        three = SingleEliminationBracket.WithWinner(["s1", "s2", "s3"], three, "r2m1", "s1");
        var two = SingleEliminationBracket.WithWinner(["s1", "s2"], NoWinners, "r1m1", "s2");

        var threePodium = SingleEliminationBracket.PodiumOf(SingleEliminationBracket.Build(["s1", "s2", "s3"], three))!;
        var twoPodium = SingleEliminationBracket.PodiumOf(SingleEliminationBracket.Build(["s1", "s2"], two))!;

        Assert.Equal(("s1", "s2"), (threePodium.ChampionSlug, threePodium.RunnerUpSlug));
        Assert.Equal(["s3"], threePodium.SharedThirdSlugs);
        Assert.Equal(("s2", "s1"), (twoPodium.ChampionSlug, twoPodium.RunnerUpSlug));
        Assert.Empty(twoPodium.SharedThirdSlugs);
    }

    [Fact]
    public void A_stored_winner_who_is_no_longer_in_the_match_is_ignored()
    {
        var bracket = SingleEliminationBracket.Build(["s1", "s2"], new Dictionary<string, string> { ["r1m1"] = "zed" });

        Assert.Equal(BracketMatchStatus.Ready, Match(bracket, "r1m1").Status);
        Assert.Null(bracket.ChampionSlug);
    }
}
