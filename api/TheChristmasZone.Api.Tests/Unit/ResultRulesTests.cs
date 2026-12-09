using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.Results;
using TheChristmasZone.Api.Tests.TestData;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>Whether a typed-in podium fits its event: the server's twin of the Admin form's checks.</summary>
public sealed class ResultRulesTests
{
    private static readonly HashSet<string> GuestList = TestFriends.JoinedSlugs.ToHashSet();
    private static readonly Dictionary<string, IReadOnlyList<string>> NoTeams = [];

    private static readonly EventShape Solo = new(EventFormat.Solo, EventScoring.Podium, NoTeams);
    private static readonly EventShape Pairs = new(EventFormat.Pairs, EventScoring.Podium, NoTeams);
    private static readonly EventShape Teams = new(EventFormat.Teams, EventScoring.Podium, new Dictionary<string, IReadOnlyList<string>>
    {
        [TestTeam.Icicle.Name] = TestTeam.Icicle.MemberSlugs,
        [TestTeam.Sleet.Name] = TestTeam.Sleet.MemberSlugs,
        [TestTeam.Slush.Name] = TestTeam.Slush.MemberSlugs
    });

    private static PlacementInput Place(int place, params string[] slugs) => new(place, slugs, null);

    private static PlacementInput TeamPlace(int place, TestTeam team) => new(place, [.. team.MemberSlugs], team.Name);

    [Fact]
    public void A_solo_podium_of_three_different_friends_is_fine()
    {
        Assert.Empty(ResultRules.ProblemsWith(Solo, [Place(1, "sam"), Place(2, "toni"), Place(3, "bea")], GuestList));
    }

    [Fact]
    public void A_solo_place_takes_one_person()
    {
        var problems = ResultRules.ProblemsWith(Solo, [Place(1, "sam", "toni"), Place(2, "dex"), Place(3, "bea")], GuestList);

        Assert.Equal(["1st place takes one person."], problems);
    }

    [Fact]
    public void A_pair_place_needs_both_partners()
    {
        var problems = ResultRules.ProblemsWith(
            Pairs, [Place(1, "bea", "toni"), Place(2, "sam"), Place(3, "dex", "pia")], GuestList);

        Assert.Equal(["2nd place needs both partners."], problems);
    }

    [Fact]
    public void A_team_podium_lists_whole_teams()
    {
        var problems = ResultRules.ProblemsWith(
            Teams, [TeamPlace(1, TestTeam.Sleet), TeamPlace(2, TestTeam.Icicle), TeamPlace(3, TestTeam.Slush)], GuestList);

        Assert.Empty(problems);
    }

    [Fact]
    public void A_team_place_must_be_a_real_team_with_its_real_members()
    {
        var problems = ResultRules.ProblemsWith(
            Teams,
            [
                new PlacementInput(1, ["bea", "faye", "pia", "sky"], "Team Blizzard"),
                new PlacementInput(2, ["andi", "drew"], "Team Icicle"),
                TeamPlace(3, TestTeam.Slush)
            ],
            GuestList);

        Assert.Equal(
            ["1st place has to be one of this event's teams.", "2nd place should list everyone on Team Icicle."],
            problems);
    }

    [Fact]
    public void Nobody_can_be_on_the_podium_twice()
    {
        var problems = ResultRules.ProblemsWith(
            Pairs, [Place(1, "bea", "toni"), Place(2, "sam", "bea"), Place(3, "dex", "pia")], GuestList);

        Assert.Equal([ResultRules.OnThePodiumTwice], problems);
    }

    [Fact]
    public void Everyone_must_be_on_the_guest_list()
    {
        var problems = ResultRules.ProblemsWith(Solo, [Place(1, "sam"), Place(2, "santa"), Place(3, "bea")], GuestList);

        Assert.Equal([ResultRules.NotOnGuestList], problems);
    }

    [Fact]
    public void An_event_without_scoring_has_no_result_and_a_tournaments_comes_from_its_bracket()
    {
        var podium = new[] { Place(1, "sam"), Place(2, "toni"), Place(3, "bea") };

        Assert.Equal([ResultRules.NoPoints], ResultRules.ProblemsWith(Solo with { Scoring = EventScoring.None }, podium, GuestList));
        Assert.Equal([ResultRules.FromTheBracket],
            ResultRules.ProblemsWith(Solo with { Scoring = EventScoring.Tournament }, podium, GuestList));
    }

    [Fact]
    public void The_validator_wants_exactly_1st_2nd_and_3rd()
    {
        var validator = new RecordResultsValidator();
        RecordResultsRequest With(params PlacementInput[] placements) => new() { Slug = "snowball-toss", Placements = placements };

        Assert.False(validator.Validate(With(Place(1, "sam"), Place(2, "toni"))).IsValid);
        Assert.False(validator.Validate(With(Place(1, "sam"), Place(1, "toni"), Place(3, "bea"))).IsValid);
        Assert.False(validator.Validate(With(Place(1, "sam"), Place(2), Place(3, "bea"))).IsValid);
        Assert.True(validator.Validate(With(Place(1, "sam"), Place(2, "toni"), Place(3, "bea"))).IsValid);
    }
}
