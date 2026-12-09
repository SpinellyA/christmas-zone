using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.Party;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>Event times (stored after the party start, sent as real times), the type defaults, and the form's rules.</summary>
public sealed class EventRulesTests
{
    private static readonly DateTimeOffset PartyStart = PartyNight.At(19, 0);
    private static readonly HashSet<string> Joined = ["andi", "bea", "cy", "dex"];

    private static EventForm Form(
        EventFormat format = EventFormat.Solo,
        EventScoring scoring = EventScoring.Podium,
        int offset = 60,
        string? host = null,
        params TeamResponse[] teams) =>
        new("Game", EventType.Game, offset, 30, null, host, "", [], format, teams, scoring, null);

    [Fact]
    public void An_offset_turns_into_a_real_time_and_back()
    {
        var start = EventTimes.StartOf(PartyStart, 225);

        Assert.Equal(new DateTimeOffset(2026, 12, 26, 14, 45, 0, TimeSpan.Zero), start); // 10:45 PM in Manila
        Assert.Equal(TimeSpan.Zero, start.Offset);
        Assert.Equal(225, EventTimes.OffsetOf(PartyStart, start));
        Assert.Equal(start.AddMinutes(45), EventTimes.EndOf(PartyStart, 225, 45));
    }

    [Fact]
    public void Seconds_round_to_the_nearest_minute_and_times_before_the_party_are_negative()
    {
        Assert.Equal(10, EventTimes.OffsetOf(PartyStart, PartyStart.AddMinutes(10).AddSeconds(29)));
        Assert.Equal(11, EventTimes.OffsetOf(PartyStart, PartyStart.AddMinutes(10).AddSeconds(30)));
        Assert.Equal(-30, EventTimes.OffsetOf(PartyStart, PartyStart.AddMinutes(-30)));
    }

    [Fact]
    public void Moving_the_party_start_moves_every_event_by_the_same_amount()
    {
        var movedStart = PartyStart.AddDays(1).AddHours(-1); // the next day, at 6 PM

        foreach (var offset in new[] { 0, 45, 300 })
        {
            Assert.Equal(TimeSpan.FromHours(23), EventTimes.StartOf(movedStart, offset) - EventTimes.StartOf(PartyStart, offset));
        }
    }

    [Fact]
    public void An_event_must_start_from_the_party_start_until_just_before_the_end()
    {
        var length = EventTimes.PartyLengthMinutes(PartyStart, PartyNight.At(3, 0));

        Assert.Equal(480, length);
        Assert.True(EventTimes.StartsWithinParty(0, length));
        Assert.True(EventTimes.StartsWithinParty(479, length));
        Assert.False(EventTimes.StartsWithinParty(480, length));
        Assert.False(EventTimes.StartsWithinParty(-1, length));
    }

    [Theory]
    [InlineData(EventType.Meal, EventFormat.Everyone, EventScoring.None, 60)]
    [InlineData(EventType.Game, EventFormat.Solo, EventScoring.Podium, 30)]
    [InlineData(EventType.Tournament, EventFormat.Solo, EventScoring.Tournament, 60)]
    [InlineData(EventType.GiftExchange, EventFormat.Everyone, EventScoring.None, 45)]
    [InlineData(EventType.Toast, EventFormat.Everyone, EventScoring.None, 15)]
    [InlineData(EventType.FreeTime, EventFormat.Everyone, EventScoring.None, 30)]
    public void Each_type_has_sensible_defaults(EventType type, EventFormat format, EventScoring scoring, int minutes)
    {
        Assert.Equal((format, scoring, minutes),
            (EventTypeDefaults.FormatFor(type), EventTypeDefaults.ScoringFor(type), EventTypeDefaults.DurationMinutesFor(type)));
    }

    [Fact]
    public void A_form_reads_its_start_against_the_party_and_fills_in_the_types_defaults()
    {
        var form = EventForm.From(new EventRequest
        {
            Title = "  Tekken  ",
            Type = EventType.Tournament,
            StartsAt = PartyStart.AddMinutes(90),
            HostSlug = " DEX ",
            Where = "  "
        }, PartyStart);

        Assert.Equal(("Tekken", 90, 60, EventFormat.Solo, EventScoring.Tournament), (form.Title, form.StartOffsetMinutes,
            form.DurationMinutes, form.Format, form.Scoring));
        Assert.Equal(("dex", (string?)null), (form.HostSlug, form.Where));
    }

    [Fact]
    public void A_sensible_form_has_no_problems()
    {
        Assert.Empty(EventRules.ProblemsWith(Form(host: "bea"), 480, Joined));
        Assert.Empty(EventRules.ProblemsWith(
            Form(EventFormat.Teams, teams: [new TeamResponse("Red", ["andi", "bea"]), new TeamResponse("Blue", ["cy", "dex"])]),
            480, Joined));
    }

    [Fact]
    public void Events_must_start_during_the_party()
    {
        Assert.Equal([EventRules.StartsOutsideParty], EventRules.ProblemsWith(Form(offset: 480), 480, Joined));
        Assert.Equal([EventRules.StartsOutsideParty], EventRules.ProblemsWith(Form(offset: -5), 480, Joined));
    }

    [Fact]
    public void Teams_are_only_for_the_teams_format_with_different_names_and_nobody_twice()
    {
        Assert.Equal([EventRules.TeamsOnlyForTeamsFormat],
            EventRules.ProblemsWith(Form(EventFormat.Pairs, teams: [new TeamResponse("Red", ["andi"])]), 480, Joined));
        Assert.Equal([EventRules.TeamNamesRepeat],
            EventRules.ProblemsWith(Form(EventFormat.Teams, teams: [new TeamResponse("Red", ["andi"]), new TeamResponse("red", ["bea"])]),
                480, Joined));
        Assert.Equal([EventRules.SomeoneOnTwoTeams],
            EventRules.ProblemsWith(Form(EventFormat.Teams, teams: [new TeamResponse("Red", ["andi"]), new TeamResponse("Blue", ["andi"])]),
                480, Joined));
        Assert.Equal([EventRules.TeamMemberNotJoined],
            EventRules.ProblemsWith(Form(EventFormat.Teams, teams: [new TeamResponse("Red", ["nova"])]), 480, Joined));
    }

    [Fact]
    public void The_host_must_have_joined_and_a_tournament_is_one_on_one()
    {
        Assert.Equal([EventRules.HostNotJoined], EventRules.ProblemsWith(Form(host: "nova"), 480, Joined));
        Assert.Equal([EventRules.TournamentIsSolo],
            EventRules.ProblemsWith(Form(EventFormat.Pairs, EventScoring.Tournament), 480, Joined));
    }

    [Fact]
    public void Party_dates_must_end_after_they_start_and_last_at_most_a_day()
    {
        Assert.Null(PartyDateRules.ProblemWith(PartyStart, PartyStart.AddHours(8)));
        Assert.Null(PartyDateRules.ProblemWith(PartyStart, PartyStart.AddHours(24)));
        Assert.Equal(PartyDateRules.EndsBeforeStart, PartyDateRules.ProblemWith(PartyStart, PartyStart));
        Assert.Equal(PartyDateRules.TooLong, PartyDateRules.ProblemWith(PartyStart, PartyStart.AddHours(24).AddMinutes(1)));
    }
}
