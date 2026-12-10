using System.Net.Http.Json;
using System.Text.Json;
using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>The Host reads every wishlist without finding out whose each one is.</summary>
[Collection(ApiCollection.Name)]
public sealed class AllWishlistsTests(PartyApiFactory factory)
{
    [Fact]
    public async Task The_Host_sees_every_list_whole_and_in_order()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        var lists = (await andi.GetFromJsonAsync<List<List<AnonymousWishResponse>>>("/api/admin/wishlists", ApiJson.Options))!;

        Assert.Equal(12, lists.Count);
        Assert.Contains(lists, list => list.Select(wish => wish.Title).SequenceEqual(["Scarf", "Lip balm"]));
    }

    [Fact]
    public async Task Nothing_in_the_answer_says_whose_a_list_is()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        using var json = JsonDocument.Parse(await andi.GetStringAsync("/api/admin/wishlists"));

        var fields = json.RootElement.EnumerateArray()
            .SelectMany(list => list.EnumerateArray())
            .SelectMany(wish => wish.EnumerateObject())
            .Select(property => property.Name)
            .ToHashSet();
        Assert.True(fields.SetEquals(["title", "note", "priceHint"]), $"Got: {string.Join(", ", fields)}");
    }
}