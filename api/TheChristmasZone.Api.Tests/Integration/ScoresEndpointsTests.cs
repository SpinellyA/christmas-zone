using System.Net.Http.Json;
using TheChristmasZone.Api.Features.Results;
using TheChristmasZone.Api.Features.Leaderboard;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>Game results and the leaderboard worked out from them.</summary>
[Collection(ApiCollection.Name)]
public sealed class ScoresEndpointsTests(PartyApiFactory factory) : IAsyncLifetime
{
    /// <summary>These routes are for signed-in friends, so every test reads them as Mika.</summary>
    private HttpClient _client = null!;

    public async Task InitializeAsync() => _client = await factory.CreateSignedInClientAsync();

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task Results_list_the_four_played_games_and_when_the_last_was_recorded()
    {
        var response = await _client.GetFromJsonAsync<GameResultsResponse>("/api/game-results", ApiJson.Options);

        Assert.NotNull(response);
        Assert.Equal(
            ["ice-breaker-bingo", "snowball-toss", "frozen-charades", "name-that-carol"],
            response.Results.Select(result => result.GameSlug));
        // Added before the party, so stamped when added rather than 9:47 PM on the night: never in the future.
        Assert.NotNull(response.LastUpdatedAt);
        Assert.True(response.LastUpdatedAt <= DateTimeOffset.UtcNow);
    }

    [Fact]
    public async Task A_team_podium_place_lists_every_member_and_the_team_name()
    {
        var response = await _client.GetFromJsonAsync<GameResultsResponse>("/api/game-results", ApiJson.Options);

        var charadesWinner = response!.Results.Single(result => result.GameSlug == "frozen-charades").Placements[0];
        Assert.Equal(1, charadesWinner.Place);
        Assert.Equal("Team Icicle", charadesWinner.TeamName);
        Assert.Equal(["andi", "drew", "mika", "tala"], charadesWinner.ParticipantSlugs);
    }

    [Fact]
    public async Task The_leaderboard_is_calculated_from_the_recorded_results()
    {
        var board = await _client.GetFromJsonAsync<List<LeaderboardEntryResponse>>("/api/leaderboard", ApiJson.Options);

        Assert.NotNull(board);
        Assert.Equal(
        [
            (1, "sam", 9), (2, "faye", 8), (2, "pia", 8), (4, "andi", 6), (4, "mika", 6), (6, "drew", 5),
            (6, "tala", 5), (8, "bea", 4), (8, "toni", 4), (8, "dex", 4), (11, "sky", 3), (12, "dana", 1)
        ], board.Select(entry => (entry.Rank, entry.Participant.Slug, entry.Points)));
        Assert.Equal("Sample Sam", board[0].Participant.FullName);
        Assert.DoesNotContain(board, entry => entry.Participant.Slug == "nova"); // invited, not playing
    }
}
