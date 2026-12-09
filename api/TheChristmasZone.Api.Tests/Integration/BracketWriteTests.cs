using System.Net;
using System.Net.Http.Json;
using TheChristmasZone.Api.Features.Brackets;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.Leaderboard;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>The Tekken tournament: the Host sets the entrants, records winners round by round, and the final writes the podium.</summary>
[Collection(WritesCollection.Name)]
public sealed class BracketWriteTests(PartyApiFactory factory) : IAsyncLifetime
{
    private const string Tekken = "/api/admin/events/tekken-tournament";

    private HttpClient _andi = null!;

    public async Task InitializeAsync() => _andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

    public Task DisposeAsync() => Task.CompletedTask;

    private async Task<EventResponse> SetEntrantsAsync(params string[] slugs)
    {
        var response = await _andi.PutAsJsonAsync($"{Tekken}/bracket/entrants", new { participantSlugs = slugs });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<EventResponse>(ApiJson.Options))!;
    }

    private async Task<EventResponse> RecordAsync(string matchId, string? winnerSlug)
    {
        var response = await _andi.PutAsJsonAsync($"{Tekken}/bracket/matches/{matchId}", new { winnerSlug });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<EventResponse>(ApiJson.Options))!;
    }

    private async Task<Dictionary<string, int>> PointsAsync() =>
        (await _andi.GetFromJsonAsync<List<LeaderboardEntryResponse>>("/api/leaderboard", ApiJson.Options))!
        .ToDictionary(entry => entry.Participant.Slug, entry => entry.Points);

    [Fact]
    public async Task A_bracket_played_to_the_final_writes_the_podium_and_undoing_the_final_takes_it_back()
    {
        var tekken = await SetEntrantsAsync("mika", "bea", "dex", "sam", "toni");
        var before = await PointsAsync();
        Assert.Equal((8, 5), (tekken.Bracket!.Size, tekken.Bracket.EntrantSlugs.Count));
        Assert.Equal(3, tekken.Bracket.AllMatches().Count(match => match.Status == BracketMatchStatus.Bye));

        // Play every ready match, player A winning, until there's a champion.
        while (tekken.Bracket!.ChampionSlug is null)
        {
            var ready = tekken.Bracket.AllMatches().First(match => match.Status == BracketMatchStatus.Ready);
            tekken = await RecordAsync(ready.Id, ready.PlayerASlug);
        }

        var final = tekken.Bracket.Rounds[^1].Matches[0];
        var semiLosers = tekken.Bracket.Rounds[^2].Matches
            .Where(match => match.Status == BracketMatchStatus.Decided)
            .Select(match => match.WinnerSlug == match.PlayerASlug ? match.PlayerBSlug! : match.PlayerASlug!)
            .ToList();
        var podium = tekken.Results!.Placements;
        Assert.Equal([final.WinnerSlug!], podium.Single(place => place.Place == 1).ParticipantSlugs);
        Assert.Equal([final.PlayerBSlug!], podium.Single(place => place.Place == 2).ParticipantSlugs);
        Assert.Equal(semiLosers, podium.Single(place => place.Place == 3).ParticipantSlugs);
        Assert.Equal(before[final.WinnerSlug!] + 5, (await PointsAsync())[final.WinnerSlug!]);

        var undone = await RecordAsync(final.Id, null);

        Assert.Null(undone.Results);
        Assert.Null(undone.Bracket!.ChampionSlug);
        Assert.Equal(BracketMatchStatus.Ready, undone.Bracket.Rounds[^1].Matches[0].Status);
        Assert.Equal(before, await PointsAsync());
    }

    [Fact]
    public async Task Changing_an_early_winner_clears_the_later_matches_on_its_path()
    {
        var tekken = await SetEntrantsAsync("mika", "bea", "dex", "sam");
        var first = tekken.Bracket!.Rounds[0].Matches[0];
        var second = tekken.Bracket.Rounds[0].Matches[1];
        await RecordAsync(first.Id, first.PlayerASlug);
        await RecordAsync(second.Id, second.PlayerASlug);
        await RecordAsync("r2m1", first.PlayerASlug);

        var changed = await RecordAsync(first.Id, first.PlayerBSlug);

        Assert.Equal(first.PlayerBSlug, changed.Bracket!.Rounds[1].Matches[0].PlayerASlug);
        Assert.Equal(BracketMatchStatus.Ready, changed.Bracket.Rounds[1].Matches[0].Status);
        Assert.Null(changed.Results);
    }

    [Fact]
    public async Task Bad_bracket_moves_are_refused()
    {
        var tekken = await SetEntrantsAsync("mika", "bea", "dex");
        var bye = tekken.Bracket!.AllMatches().Single(match => match.Status == BracketMatchStatus.Bye);
        var ready = tekken.Bracket.AllMatches().Single(match => match.Status == BracketMatchStatus.Ready);

        var byeMatch = await _andi.PutAsJsonAsync($"{Tekken}/bracket/matches/{bye.Id}", new { winnerSlug = bye.WinnerSlug });
        var waiting = await _andi.PutAsJsonAsync($"{Tekken}/bracket/matches/r2m1", new { winnerSlug = "mika" });
        var outsider = await _andi.PutAsJsonAsync($"{Tekken}/bracket/matches/{ready.Id}", new { winnerSlug = "pia" });
        var noMatch = await _andi.PutAsJsonAsync($"{Tekken}/bracket/matches/r7m7", new { winnerSlug = "mika" });
        var notJoined = await _andi.PutAsJsonAsync($"{Tekken}/bracket/entrants", new { participantSlugs = new[] { "mika", "nova" } });
        var tooFew = await _andi.PutAsJsonAsync($"{Tekken}/bracket/entrants", new { participantSlugs = new[] { "mika" } });
        var notATournament = await _andi.PutAsJsonAsync("/api/admin/events/snowball-toss/bracket/entrants",
            new { participantSlugs = new[] { "mika", "bea" } });

        Assert.Equal(HttpStatusCode.Conflict, byeMatch.StatusCode);
        Assert.Contains(SingleEliminationBracket.MatchIsBye, await ApiErrors.MessagesAsync(byeMatch));
        Assert.Equal(HttpStatusCode.Conflict, waiting.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, outsider.StatusCode);
        Assert.Contains(SingleEliminationBracket.WinnerNotInMatch, await ApiErrors.MessagesAsync(outsider));
        Assert.Equal(HttpStatusCode.NotFound, noMatch.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, notJoined.StatusCode);
        Assert.Contains(SetEntrantsEndpoint.NotJoined, await ApiErrors.MessagesAsync(notJoined));
        Assert.Equal(HttpStatusCode.BadRequest, tooFew.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, notATournament.StatusCode);
        Assert.Contains(TournamentLookup.NotATournament, await ApiErrors.MessagesAsync(notATournament));
    }

    [Fact]
    public async Task Setting_the_entrants_again_starts_a_fresh_bracket()
    {
        var tekken = await SetEntrantsAsync("mika", "bea");
        tekken = await RecordAsync("r1m1", tekken.Bracket!.Rounds[0].Matches[0].PlayerASlug);
        Assert.NotNull(tekken.Results);

        var fresh = await SetEntrantsAsync("dex", "sam", "toni", "pia");

        Assert.Null(fresh.Results);
        Assert.Equal(["dex", "pia", "sam", "toni"], fresh.Bracket!.EntrantSlugs.Order());
        Assert.All(fresh.Bracket.AllMatches(), match => Assert.NotEqual(BracketMatchStatus.Decided, match.Status));
    }
}
