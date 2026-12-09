using System.Net.Http.Json;
using TheChristmasZone.Api.Features.Awards;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>The awards unseal at the reveal time by the server's clock; before that, only their names go out.</summary>
[Collection(WritesCollection.Name)]
public sealed class AwardEndpointTests(PartyApiFactory factory)
{
    [Fact]
    public async Task Before_the_reveal_only_the_award_names_are_sent()
    {
        var mika = await factory.CreateSignedInClientAsync();

        var response = await mika.GetAsync("/api/awards");
        var awards = await response.Content.ReadFromJsonAsync<AwardsResponse>(ApiJson.Options);
        var json = await response.Content.ReadAsStringAsync();

        Assert.True(awards!.IsSealed);
        Assert.Equal(5, awards.Awards.Count);
        Assert.Equal("Most Festive Sweater", awards.Awards[0].Name);
        Assert.All(awards.Awards, award =>
        {
            Assert.Null(award.WinnerSlug);
            Assert.Null(award.Description);
        });
        Assert.DoesNotContain("Paris", json);
    }

    [Fact]
    public async Task From_the_reveal_time_the_winners_are_sent()
    {
        var before = await factory.ChangePartyAsync(party => party.AwardsRevealAt = DateTimeOffset.UtcNow.AddMinutes(-1));
        try
        {
            var mika = await factory.CreateSignedInClientAsync();

            var awards = await mika.GetFromJsonAsync<AwardsResponse>("/api/awards", ApiJson.Options);

            Assert.False(awards!.IsSealed);
            Assert.Equal(new AwardResponse("Most Festive Sweater", "Strutted the runway like it was Paris.", "bea"),
                awards.Awards[0]);
            // A category nobody has won yet stays empty.
            Assert.Equal(new AwardResponse("Snowball MVP", null, null), awards.Awards[^1]);
        }
        finally
        {
            await factory.RestorePartyAsync(before);
        }
    }
}
