using System.Net;
using System.Net.Http.Json;
using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>The Host can look up who buys for whom; a friend can't.</summary>
[Collection(ApiCollection.Name)]
public sealed class AllMatchesTests(PartyApiFactory factory)
{
    private const string Matches = "/api/admin/secret-santa/matches";

    [Fact]
    public async Task The_Host_sees_one_match_for_everyone_in_the_draw()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        var matches = (await andi.GetFromJsonAsync<List<GiftPair>>(Matches, ApiJson.Options))!;

        Assert.NotEmpty(matches);
        Assert.Equal(matches.Count, matches.Select(match => match.ReceiverSlug).Distinct().Count());
        Assert.All(matches, match => Assert.NotEqual(match.GiverSlug, match.ReceiverSlug));
        Assert.Equal(matches.Select(match => match.GiverSlug).Order(StringComparer.Ordinal), matches.Select(match => match.GiverSlug));
    }

    [Fact]
    public async Task A_friend_is_refused()
    {
        var mika = await factory.CreateSignedInClientAsync(PartyApiFactory.Mika);

        Assert.Equal(HttpStatusCode.Forbidden, (await mika.GetAsync(Matches)).StatusCode);
    }
}
