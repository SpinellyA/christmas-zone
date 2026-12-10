using System.Net;
using System.Net.Http.Json;
using TheChristmasZone.Api.Features.Info;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Location;
using TheChristmasZone.Api.Features.Party;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>What the Host edits from Admin: the gift budget, the Info page and the house's map link.</summary>
[Collection(WritesCollection.Name)]
public sealed class HostEditsTests(PartyApiFactory factory)
{
    [Fact]
    public async Task The_Host_changes_the_gift_budget_and_everyone_hears_PartyChanged()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        await using var tv = await HubListener.ConnectAsync(
            factory.CreateHubConnection(await factory.CreateDisplayTokenAsync(), tokenInQueryString: true));
        try
        {
            var response = await andi.PutAsJsonAsync("/api/admin/party/gift-budget", new { giftBudget = " ₱500 to ₱800 " });
            var party = await factory.CreateClient().GetFromJsonAsync<PartyDetailsResponse>("/api/party", ApiJson.Options);

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Equal("₱500 to ₱800", party!.GiftBudget);
            await tv.WaitForAsync(PartyHubEvents.PartyChanged);
        }
        finally
        {
            await andi.PutAsJsonAsync("/api/admin/party/gift-budget", new { giftBudget = "₱1,000" });
        }
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("A budget that goes on and on for far too long")]
    public async Task A_blank_or_endless_budget_is_refused(string giftBudget)
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        var response = await andi.PutAsJsonAsync("/api/admin/party/gift-budget", new { giftBudget });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Saving_the_info_page_replaces_it_and_sets_the_public_dress_code()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        try
        {
            await SaveInfoAsync(andi, [new("Old", null, ["Gone"])], [new("Old?", "Gone.")]);
            var response = await SaveInfoAsync(
                andi,
                [new("Dress code", "Wear red.", ["Or green"]), new("Bring", " ", ["A gift", "A cup"])],
                [new("When?", "Seven.")]);

            var sections = (await andi.GetFromJsonAsync<List<InfoSectionResponse>>("/api/info/sections", ApiJson.Options))!;
            var faq = (await andi.GetFromJsonAsync<List<FaqItemResponse>>("/api/info/faq", ApiJson.Options))!;
            var dressCode = await factory.CreateClient().GetFromJsonAsync<DressCodeResponse>("/api/info/dress-code", ApiJson.Options);

            Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
            Assert.Equal(["Dress code", "Bring"], sections.Select(section => section.Title));
            Assert.Null(sections[1].Headline);
            Assert.Equal(["A gift", "A cup"], sections[1].Points);
            Assert.Equal(new FaqItemResponse("When?", "Seven."), Assert.Single(faq));
            Assert.Equal("Wear red.", dressCode!.Headline);
        }
        finally
        {
            await SaveInfoAsync(andi, [], []);
        }
    }

    [Fact]
    public async Task An_info_topic_without_a_title_is_refused()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        var response = await SaveInfoAsync(andi, [new(" ", null, [])], []);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task The_house_link_shows_to_friends_and_can_be_removed()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        await andi.PutAsJsonAsync("/api/admin/venue/house-map-url", new { houseMapUrl = "https://maps.example/house" });
        var withLink = await andi.GetFromJsonAsync<VenueResponse>("/api/venue", ApiJson.Options);
        await andi.PutAsJsonAsync("/api/admin/venue/house-map-url", new { houseMapUrl = "" });
        var without = await andi.GetFromJsonAsync<VenueResponse>("/api/venue", ApiJson.Options);

        Assert.Equal("https://maps.example/house", withLink!.HouseMapUrl);
        Assert.Null(without!.HouseMapUrl);
    }

    [Theory]
    [InlineData("javascript:alert(1)")]
    [InlineData("http://maps.example")]
    [InlineData("maps")]
    public async Task A_house_link_that_is_not_https_is_refused(string houseMapUrl)
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        var response = await andi.PutAsJsonAsync("/api/admin/venue/house-map-url", new { houseMapUrl });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private static Task<HttpResponseMessage> SaveInfoAsync(
        HttpClient host, InfoSectionResponse[] sections, FaqItemResponse[] faq) =>
        host.PutAsJsonAsync("/api/admin/info", new { sections, faq });
}