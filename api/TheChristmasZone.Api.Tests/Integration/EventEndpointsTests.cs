using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>Reading the program: public, in start order, with real times; results and brackets only for the party.</summary>
[Collection(ApiCollection.Name)]
public sealed class EventEndpointsTests(PartyApiFactory factory)
{
    private static readonly string[] SeededSlugs =
    [
        "doors-open", "welcome-toast", "dinner", "tiktok-dance-off", "truth-or-dare", "tekken-tournament",
        "secret-santa-exchange", "midnight-toast"
    ];

    private static async Task<List<EventResponse>> EventsAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<List<EventResponse>>("/api/events", ApiJson.Options))!;

    [Fact]
    public async Task The_program_is_public_and_in_start_order_with_the_seeded_events()
    {
        var events = await EventsAsync(factory.CreateClient());

        Assert.Equal(14, events.Count); // the 8 seeded events plus the test party's 6 games
        Assert.All(SeededSlugs, slug => Assert.Contains(events, partyEvent => partyEvent.Slug == slug));
        Assert.Equal(events.OrderBy(partyEvent => partyEvent.StartsAt).Select(partyEvent => partyEvent.Slug),
            events.Select(partyEvent => partyEvent.Slug));
        Assert.Equal("doors-open", events[0].Slug); // starts with Ice Breaker Bingo, but sorts first
        Assert.Equal("midnight-toast", events[^1].Slug);
    }

    [Fact]
    public async Task Times_are_real_and_follow_the_party_start()
    {
        var dinner = (await EventsAsync(factory.CreateClient())).Single(partyEvent => partyEvent.Slug == "dinner");

        Assert.Equal((45, 60), (dinner.StartOffsetMinutes, dinner.DurationMinutes));
        Assert.Equal(new DateTimeOffset(2026, 12, 26, 11, 45, 0, TimeSpan.Zero), dinner.StartsAt); // 7:45 PM in Manila
        Assert.Equal(dinner.StartsAt.AddMinutes(60), dinner.EndsAt);
        Assert.Equal((EventType.Meal, EventFormat.Everyone, EventScoring.None), (dinner.Type, dinner.Format, dinner.Scoring));
    }

    [Fact]
    public async Task The_seeded_examples_have_the_right_types()
    {
        var events = (await EventsAsync(factory.CreateClient())).ToDictionary(partyEvent => partyEvent.Slug);

        Assert.Equal((EventType.Tournament, EventScoring.Tournament, EventFormat.Solo),
            (events["tekken-tournament"].Type, events["tekken-tournament"].Scoring, events["tekken-tournament"].Format));
        Assert.Equal(EventType.GiftExchange, events["secret-santa-exchange"].Type);
        Assert.Equal((EventType.Game, EventFormat.Pairs, EventScoring.Podium),
            (events["tiktok-dance-off"].Type, events["tiktok-dance-off"].Format, events["tiktok-dance-off"].Scoring));
        Assert.Equal(EventScoring.None, events["truth-or-dare"].Scoring);
    }

    [Fact]
    public async Task Results_are_only_for_signed_in_friends_and_the_TV()
    {
        var forged = factory.CreateClient();
        forged.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", "not.a.token");

        var publicView = await EventsAsync(factory.CreateClient());
        var forgedView = await EventsAsync(forged);
        var friendView = await EventsAsync(await factory.CreateSignedInClientAsync());
        var tvView = await EventsAsync(await factory.CreateDisplayClientAsync());

        Assert.All(publicView, partyEvent => Assert.Null(partyEvent.Results));
        Assert.All(forgedView, partyEvent => Assert.Null(partyEvent.Results));
        foreach (var view in new[] { friendView, tvView })
        {
            var snowball = view.Single(partyEvent => partyEvent.Slug == "snowball-toss").Results;
            Assert.NotNull(snowball);
            Assert.Equal(["sam"], snowball.Placements.Single(place => place.Place == 1).ParticipantSlugs);
            Assert.Null(view.Single(partyEvent => partyEvent.Slug == "dinner").Results);
        }
    }

    [Fact]
    public async Task One_event_has_its_teams_and_an_unknown_one_is_not_found()
    {
        var charades = await factory.CreateClient().GetFromJsonAsync<EventResponse>("/api/events/frozen-charades", ApiJson.Options);
        var unknown = await factory.CreateClient().GetAsync("/api/events/hide-and-seek");

        Assert.Equal(EventFormat.Teams, charades!.Format);
        Assert.Equal(["Team Icicle", "Team Sleet", "Team Slush"], charades.Teams.Select(team => team.Name));
        Assert.Equal(["andi", "drew", "mika", "tala"], charades.Teams[0].MemberSlugs);
        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
    }
}
