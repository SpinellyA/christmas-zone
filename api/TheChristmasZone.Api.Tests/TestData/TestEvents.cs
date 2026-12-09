using TheChristmasZone.Api.Features.Events;

namespace TheChristmasZone.Api.Tests.TestData;

/// <summary>
/// Six test-only games (the old mock program), added to the test party on top of the API's own seeded program, so the
/// results and leaderboard tests have played events to work with. Offsets are minutes after 7 PM.
/// </summary>
public static class TestEvents
{
    public static List<PartyEvent> Create() =>
    [
        Game("ice-breaker-bingo", "Ice Breaker Bingo", 0, 165, EventFormat.Solo),
        Game("snowball-toss", "Snowball Toss", 90, 20, EventFormat.Solo),
        Game("frozen-charades", "Frozen Charades", 110, 30, EventFormat.Teams),
        Game("name-that-carol", "Name That Carol", 140, 25, EventFormat.Solo),
        Game("wrap-battle", "Wrap Battle", 170, 25, EventFormat.Pairs),
        Game("ugly-sweater-runway", "Ugly Sweater Runway", 195, 20, EventFormat.Solo)
    ];

    private static PartyEvent Game(string slug, string title, int offset, int duration, EventFormat format) => new()
    {
        Slug = slug,
        Title = title,
        Type = EventType.Game,
        StartOffsetMinutes = offset,
        DurationMinutes = duration,
        Agenda = $"{title}, for the tests.",
        Rules = ["Play fair."],
        Format = format,
        Scoring = EventScoring.Podium,
        SortOrder = 100 + offset
    };
}
