using System.Net;
using System.Net.Http.Json;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.Leaderboard;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Party;
using TheChristmasZone.Api.Features.Results;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>The Host adds, edits, removes and reorders events, and records their results.</summary>
[Collection(WritesCollection.Name)]
public sealed class EventWriteTests(PartyApiFactory factory) : IAsyncLifetime
{
    private static readonly DateTimeOffset PartyStart = PartyNight.At(19, 0);

    private HttpClient _andi = null!;

    public async Task InitializeAsync() => _andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

    public Task DisposeAsync() => Task.CompletedTask;

    private static object Solo(string first, string second, string third) => new
    {
        placements = new[]
        {
            new { place = 1, participantSlugs = new[] { first } },
            new { place = 2, participantSlugs = new[] { second } },
            new { place = 3, participantSlugs = new[] { third } }
        }
    };

    private async Task<Dictionary<string, int>> PointsAsync() =>
        (await _andi.GetFromJsonAsync<List<LeaderboardEntryResponse>>("/api/leaderboard", ApiJson.Options))!
        .ToDictionary(entry => entry.Participant.Slug, entry => entry.Points);

    [Fact]
    public async Task The_Host_adds_edits_and_removes_an_event_and_everyone_hears_about_it()
    {
        await using var tv = await HubListener.ConnectAsync(
            factory.CreateHubConnection(await factory.CreateDisplayTokenAsync(), tokenInQueryString: true));

        var created = await _andi.PostAsJsonAsync("/api/admin/events",
            new { title = "Karaoke Battle", type = "Game", startsAt = PartyStart.AddHours(4) });
        var karaoke = (await created.Content.ReadFromJsonAsync<EventResponse>(ApiJson.Options))!;

        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        Assert.Equal(("karaoke-battle", 240, 30, EventFormat.Solo, EventScoring.Podium),
            (karaoke.Slug, karaoke.StartOffsetMinutes, karaoke.DurationMinutes, karaoke.Format, karaoke.Scoring));
        Assert.Equal(PartyStart.AddHours(4), karaoke.StartsAt);

        var edited = await _andi.PutAsJsonAsync("/api/admin/events/karaoke-battle", new
        {
            title = "Karaoke Showdown",
            type = "Game",
            startsAt = PartyStart.AddHours(4).AddMinutes(15),
            durationMinutes = 40,
            where = "Garage",
            hostSlug = "pia",
            agenda = "Sing.",
            rules = new[] { "One song each." },
            format = "Teams",
            teams = new[] { new { name = "Altos", memberSlugs = new[] { "bea", "sky" } }, new { name = "Tenors", memberSlugs = new[] { "sam", "dex" } } },
            scoring = "Podium",
            whatToBring = "Your voice"
        });
        var showdown = (await edited.Content.ReadFromJsonAsync<EventResponse>(ApiJson.Options))!;

        Assert.Equal(HttpStatusCode.OK, edited.StatusCode);
        Assert.Equal(("karaoke-battle", "Karaoke Showdown", 255, 40, "Garage", "pia"),
            (showdown.Slug, showdown.Title, showdown.StartOffsetMinutes, showdown.DurationMinutes, showdown.Where, showdown.HostSlug));
        Assert.Equal(["Altos", "Tenors"], showdown.Teams.Select(team => team.Name));

        var removed = await _andi.DeleteAsync("/api/admin/events/karaoke-battle");
        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _andi.GetAsync("/api/events/karaoke-battle")).StatusCode);

        await tv.WaitForAsync(PartyHubEvents.ProgramChanged,
            message => message.PayloadJson == """{"slug":"karaoke-battle"}""");
        Assert.Equal(3, tv.Heard.Count(message => message.Event == PartyHubEvents.ProgramChanged));
    }

    [Fact]
    public async Task A_bad_event_form_is_refused_with_a_message()
    {
        async Task<List<string>> RefusedAsync(object form)
        {
            var response = await _andi.PostAsJsonAsync("/api/admin/events", form);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            return await ApiErrors.MessagesAsync(response);
        }

        Assert.Contains(EventRules.StartsOutsideParty,
            await RefusedAsync(new { title = "Too early", type = "Toast", startsAt = PartyStart.AddMinutes(-10) }));
        Assert.Contains(EventRules.TeamsOnlyForTeamsFormat, await RefusedAsync(new
        {
            title = "Solo with teams", type = "Game", startsAt = PartyStart, format = "Solo",
            teams = new[] { new { name = "A", memberSlugs = new[] { "bea" } } }
        }));
        Assert.Contains(EventRules.HostNotJoined,
            await RefusedAsync(new { title = "Nova's toast", type = "Toast", startsAt = PartyStart, hostSlug = "nova" }));
        Assert.Contains(EventValidator.NeedsType, await RefusedAsync(new { title = "No type", startsAt = PartyStart }));
        Assert.Contains(EventRules.TournamentIsSolo,
            await RefusedAsync(new { title = "Pairs cup", type = "Tournament", startsAt = PartyStart, format = "Pairs" }));
    }

    [Fact]
    public async Task Editing_or_removing_an_unknown_event_is_not_found()
    {
        var edit = await _andi.PutAsJsonAsync("/api/admin/events/hide-and-seek", new { title = "X", type = "Game", startsAt = PartyStart });
        var remove = await _andi.DeleteAsync("/api/admin/events/hide-and-seek");

        Assert.Equal(HttpStatusCode.NotFound, edit.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, remove.StatusCode);
    }

    [Fact]
    public async Task Recording_a_result_changes_the_leaderboard_and_clearing_it_takes_the_points_back()
    {
        var before = await PointsAsync();

        var recorded = await _andi.PutAsJsonAsync("/api/admin/events/tiktok-dance-off/results", new
        {
            placements = new[]
            {
                new { place = 1, participantSlugs = new[] { "bea", "toni" } },
                new { place = 2, participantSlugs = new[] { "sam", "dex" } },
                new { place = 3, participantSlugs = new[] { "pia", "sky" } }
            }
        });
        var saved = (await recorded.Content.ReadFromJsonAsync<EventResponse>(ApiJson.Options))!;
        var during = await PointsAsync();
        var cleared = await _andi.DeleteAsync("/api/admin/events/tiktok-dance-off/results");
        var after = await PointsAsync();

        Assert.Equal(HttpStatusCode.OK, recorded.StatusCode);
        Assert.Equal(["bea", "toni"], saved.Results!.Placements[0].ParticipantSlugs);
        Assert.InRange(saved.Results.RecordedAt, DateTimeOffset.UtcNow.AddMinutes(-1), DateTimeOffset.UtcNow.AddMinutes(1));
        Assert.Equal(before["bea"] + 5, during["bea"]);
        Assert.Equal(before["sky"] + 1, during["sky"]);
        Assert.Equal(HttpStatusCode.NoContent, cleared.StatusCode);
        Assert.Equal(before, after);
    }

    [Fact]
    public async Task Recording_again_replaces_the_podium()
    {
        await _andi.PutAsJsonAsync("/api/admin/events/ugly-sweater-runway/results", Solo("bea", "faye", "tala"));
        var again = await _andi.PutAsJsonAsync("/api/admin/events/ugly-sweater-runway/results", Solo("tala", "bea", "faye"));
        var runway = (await again.Content.ReadFromJsonAsync<EventResponse>(ApiJson.Options))!;

        Assert.Equal(["tala"], runway.Results!.Placements.Single(place => place.Place == 1).ParticipantSlugs);
        Assert.Equal(3, runway.Results.Placements.Count);
        await _andi.DeleteAsync("/api/admin/events/ugly-sweater-runway/results");
    }

    [Fact]
    public async Task Results_fit_the_event_and_only_scored_events_take_them()
    {
        var noPoints = await _andi.PutAsJsonAsync("/api/admin/events/truth-or-dare/results", Solo("sam", "toni", "bea"));
        var tournament = await _andi.PutAsJsonAsync("/api/admin/events/tekken-tournament/results", Solo("sam", "toni", "bea"));
        var unknown = await _andi.PutAsJsonAsync("/api/admin/events/musical-chairs/results", Solo("sam", "toni", "bea"));
        var invited = await _andi.PutAsJsonAsync("/api/admin/events/snowball-toss/results", Solo("nova", "toni", "bea"));
        var twice = await _andi.PutAsJsonAsync("/api/admin/events/snowball-toss/results", Solo("sam", "sam", "bea"));
        var missing = await _andi.PutAsJsonAsync("/api/admin/events/snowball-toss/results",
            new { placements = new[] { new { place = 1, participantSlugs = new[] { "sam" } } } });
        var lonePartner = await _andi.PutAsJsonAsync("/api/admin/events/wrap-battle/results", Solo("bea", "sam", "pia"));

        Assert.Equal(HttpStatusCode.BadRequest, noPoints.StatusCode);
        Assert.Contains(ResultRules.NoPoints, await ApiErrors.MessagesAsync(noPoints));
        Assert.Equal(HttpStatusCode.Conflict, tournament.StatusCode);
        Assert.Contains(ResultRules.FromTheBracket, await ApiErrors.MessagesAsync(tournament));
        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
        Assert.Contains(ResultRules.NotOnGuestList, await ApiErrors.MessagesAsync(invited));
        Assert.Contains(ResultRules.OnThePodiumTwice, await ApiErrors.MessagesAsync(twice));
        Assert.Contains(RecordResultsValidator.FillInEveryPlace, await ApiErrors.MessagesAsync(missing));
        Assert.Equal(HttpStatusCode.BadRequest, lonePartner.StatusCode);
    }

    [Fact]
    public async Task Scoring_cannot_be_turned_off_while_the_event_has_a_result()
    {
        var response = await _andi.PutAsJsonAsync("/api/admin/events/snowball-toss",
            new { title = "Snowball Toss", type = "Game", startsAt = PartyStart.AddMinutes(90), scoring = "None" });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Contains(UpdateEventEndpoint.HasResults, await ApiErrors.MessagesAsync(response));
    }

    [Fact]
    public async Task The_Host_reorders_the_program_with_every_slug_once()
    {
        var events = (await _andi.GetFromJsonAsync<List<EventResponse>>("/api/events", ApiJson.Options))!;
        var reversed = events.Select(partyEvent => partyEvent.Slug).Reverse().ToList();

        var reorder = await _andi.PutAsJsonAsync("/api/admin/events/order", new { slugs = reversed });
        var missingOne = await _andi.PutAsJsonAsync("/api/admin/events/order", new { slugs = reversed.Skip(1) });
        var program = (await reorder.Content.ReadFromJsonAsync<List<EventResponse>>(ApiJson.Options))!;
        await _andi.PutAsJsonAsync("/api/admin/events/order", new { slugs = events.Select(partyEvent => partyEvent.Slug) });

        Assert.Equal(HttpStatusCode.OK, reorder.StatusCode);
        Assert.Equal(1, program.Single(partyEvent => partyEvent.Slug == reversed[0]).SortOrder);
        // Listed by start time; the order breaks ties: Ice Breaker Bingo now comes before Doors open (both at 7 PM).
        Assert.Equal(["ice-breaker-bingo", "doors-open"], program.Take(2).Select(partyEvent => partyEvent.Slug));
        Assert.Equal(HttpStatusCode.BadRequest, missingOne.StatusCode);
        Assert.Contains(ReorderEventsEndpoint.EverySlugOnce, await ApiErrors.MessagesAsync(missingOne));
    }
}
