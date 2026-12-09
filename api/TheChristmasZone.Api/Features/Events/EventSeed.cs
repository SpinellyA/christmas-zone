namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// The first program for a new database: the owner's first examples (dinner, a TikTok game, Truth or Dare, the Tekken
/// tournament, the Secret Santa exchange) plus a few fillers. Times are minutes after the party starts (7 PM), so they
/// follow the party wherever the Host moves it. No people yet: hosts, teams and brackets come once friends have joined.
/// </summary>
public static class EventSeed
{
    public static List<PartyEvent> Create() =>
    [
        new()
        {
            Slug = "doors-open",
            Title = "Doors open",
            Type = EventType.FreeTime,
            StartOffsetMinutes = 0,
            DurationMinutes = 30,
            Where = "Front door",
            Agenda = "Grab a drink, find your name tag and say hi.",
            Format = EventFormat.Everyone,
            Scoring = EventScoring.None
        },
        new()
        {
            Slug = "welcome-toast",
            Title = "Welcome toast",
            Type = EventType.Toast,
            StartOffsetMinutes = 30,
            DurationMinutes = 15,
            Where = "Living room",
            Agenda = "The Host raises a glass and goes over the house rules.",
            Format = EventFormat.Everyone,
            Scoring = EventScoring.None
        },
        new()
        {
            Slug = "dinner",
            Title = "Potluck dinner",
            Type = EventType.Meal,
            StartOffsetMinutes = 45,
            DurationMinutes = 60,
            Where = "Dining table",
            Agenda = "Everyone's dishes on the long table. Eat first, games after.",
            Format = EventFormat.Everyone,
            Scoring = EventScoring.None,
            WhatToBring = "Your potluck dish (see the Potluck page)"
        },
        new()
        {
            Slug = "tiktok-dance-off",
            Title = "TikTok Dance-Off",
            Type = EventType.Game,
            StartOffsetMinutes = 105,
            DurationMinutes = 30,
            Where = "Living room",
            Agenda = "Pairs learn a trending TikTok dance and perform it for the room.",
            Rules =
            [
                "Each pair draws a trending dance from the hat.",
                "Five minutes to learn it, then perform it once.",
                "The room votes; you can't vote for your own pair."
            ],
            Format = EventFormat.Pairs,
            Scoring = EventScoring.Podium,
            WhatToBring = "A phone with TikTok, and comfy shoes"
        },
        new()
        {
            Slug = "truth-or-dare",
            Title = "Truth or Dare",
            Type = EventType.Game,
            StartOffsetMinutes = 135,
            DurationMinutes = 30,
            Where = "Living room",
            Agenda = "The classic, in a circle. Keep it fun, keep it kind.",
            Rules =
            [
                "Spin the bottle to pick who's up.",
                "Truth or dare: your call, but only two truths in a row.",
                "Anyone can pass once, no questions asked."
            ],
            Format = EventFormat.Everyone,
            Scoring = EventScoring.None
        },
        new()
        {
            Slug = "tekken-tournament",
            Title = "Tekken Tournament",
            Type = EventType.Tournament,
            StartOffsetMinutes = 165,
            DurationMinutes = 60,
            Where = "Living room TV",
            Agenda = "Single elimination, one-on-one. The champion takes the crown (and 5 points).",
            Rules =
            [
                "Best of three rounds per match; the final is best of five.",
                "Pick any character; switching between matches is fine.",
                "The loser hands the controller to the next match."
            ],
            Format = EventFormat.Solo,
            Scoring = EventScoring.Tournament,
            WhatToBring = "Your own controller, if you have one"
        },
        new()
        {
            Slug = "secret-santa-exchange",
            Title = "Secret Santa exchange",
            Type = EventType.GiftExchange,
            StartOffsetMinutes = 225,
            DurationMinutes = 45,
            Where = "By the tree",
            Agenda = "Sit in a circle; givers reveal themselves one by one. The whole gift ring shows on the site as it starts.",
            Format = EventFormat.Everyone,
            Scoring = EventScoring.None,
            WhatToBring = "Your wrapped gift, name tag only"
        },
        new()
        {
            Slug = "midnight-toast",
            Title = "Midnight toast and group photo",
            Type = EventType.Toast,
            StartOffsetMinutes = 300,
            DurationMinutes = 15,
            Where = "Living room",
            Agenda = "One last toast, then everyone lines up for the photo.",
            Format = EventFormat.Everyone,
            Scoring = EventScoring.None
        }
    ];
}
