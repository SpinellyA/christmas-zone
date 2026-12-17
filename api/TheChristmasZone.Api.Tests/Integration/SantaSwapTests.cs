using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Tests.Infrastructure;
using TheChristmasZone.Api.Tests.TestData;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// Two friends swap matches. Every test starts from the fixed ring in <see cref="TestSantaDraw"/>:
/// andi, pia, bea, dex, dana, toni, mika, sky, drew, faye, sam, tala, and back to andi.
/// </summary>
[Collection(WritesCollection.Name)]
public sealed class SantaSwapTests(PartyApiFactory factory) : IAsyncLifetime
{
    private const string Swaps = "/api/secret-santa/swaps";
    private HttpClient _andi = null!;
    private HttpClient _mika = null!;

    public async Task InitializeAsync()
    {
        _andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        _mika = await factory.CreateSignedInClientAsync(PartyApiFactory.Mika);
        await ResetDrawAsync();
    }

    public Task DisposeAsync() => ResetDrawAsync();

    private async Task ResetDrawAsync()
    {
        await factory.ChangePartyAsync(party => party.SecretSantaState = SecretSantaState.Drawn);
        await StoreDrawAsync(TestSantaDraw.Pairs);
    }

    private async Task StoreDrawAsync(IEnumerable<(string Giver, string Receiver)> pairs)
    {
        await using var db = factory.CreateDbContext();
        await db.SantaSwapRequests.ExecuteDeleteAsync();
        await db.SantaPairings.ExecuteDeleteAsync();
        var people = await db.Participants.ToDictionaryAsync(person => person.Slug);
        db.SantaPairings.AddRange(pairs.Select(pair =>
            new SantaPairing { Giver = people[pair.Giver], Receiver = people[pair.Receiver] }));
        await db.SaveChangesAsync();
    }

    private static Task<HttpResponseMessage> AskAsync(HttpClient client, string recipientSlug) =>
        client.PostAsJsonAsync(Swaps, new { recipientSlug });

    private static async Task<SantaSwapsResponse> MySwapsAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<SantaSwapsResponse>(Swaps, ApiJson.Options))!;

    private static async Task<string> MyMatchAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<MatchResponse>("/api/secret-santa/match", ApiJson.Options))!.ReceiverSlug;

    private static async Task<HttpResponseMessage> AnswerAsync(HttpClient client, string answer)
    {
        var request = Assert.Single((await MySwapsAsync(client)).Incoming);
        return await client.PostAsync($"{Swaps}/{request.Id}/{answer}", null);
    }

    [Fact]
    public async Task Accepting_exchanges_the_two_matches_and_both_hear_who_they_swapped_with()
    {
        var asked = await AskAsync(_andi, "mika");
        var waiting = Assert.Single((await MySwapsAsync(_mika)).Incoming);
        var accepted = await AnswerAsync(_mika, "accept");

        Assert.Equal(HttpStatusCode.OK, asked.StatusCode);
        Assert.Equal(("andi", true), (waiting.SenderSlug, waiting.CanAccept));
        Assert.Equal(HttpStatusCode.OK, accepted.StatusCode);
        Assert.Equal("sky", await MyMatchAsync(_andi));
        Assert.Equal("pia", await MyMatchAsync(_mika));
        Assert.Equal("mika", (await MySwapsAsync(_andi)).SwappedWithSlug);
        Assert.Equal("andi", (await MySwapsAsync(_mika)).SwappedWithSlug);
        Assert.Null((await MySwapsAsync(_andi)).Outgoing);
        // They read the wishlist of their new match, and no longer the old one's.
        Assert.Equal(HttpStatusCode.OK, (await _andi.GetAsync("/api/wishlists/sky")).StatusCode);
        Assert.NotEqual(HttpStatusCode.OK, (await _andi.GetAsync("/api/wishlists/pia")).StatusCode);
    }

    [Fact]
    public async Task Declining_changes_nothing_and_the_sender_can_ask_someone_else()
    {
        await AskAsync(_andi, "mika");
        await AnswerAsync(_mika, "decline");

        var outgoing = (await MySwapsAsync(_andi)).Outgoing!;
        var askAgain = await AskAsync(_andi, "dana");

        Assert.Equal(("mika", true), (outgoing.RecipientSlug, outgoing.WasDeclined));
        Assert.Equal("pia", await MyMatchAsync(_andi));
        Assert.Equal(HttpStatusCode.OK, askAgain.StatusCode);
        Assert.Equal("dana", (await MySwapsAsync(_andi)).Outgoing!.RecipientSlug);
    }

    [Fact]
    public async Task Asking_your_own_Secret_Santa_looks_like_any_other_request_to_you_but_they_cannot_accept()
    {
        // Mika buys for Andi here, and Andi must not be able to tell.
        await StoreDrawAsync(
            [("mika", "andi"), ("andi", "pia"), ("pia", "bea"), ("bea", "dex"), ("dex", "dana"), ("dana", "toni"), ("toni", "mika")]);

        var asked = await AskAsync(_andi, "mika");
        var andiSees = await MySwapsAsync(_andi);
        var mikaSees = Assert.Single((await MySwapsAsync(_mika)).Incoming);
        var accepted = await AnswerAsync(_mika, "accept");

        Assert.Equal(HttpStatusCode.OK, asked.StatusCode);
        Assert.Contains("mika", andiSees.CanAsk);
        Assert.Equal(("mika", false), (andiSees.Outgoing!.RecipientSlug, andiSees.Outgoing.WasDeclined));
        Assert.False(mikaSees.CanAccept);
        Assert.Equal(HttpStatusCode.Conflict, accepted.StatusCode);
        Assert.Equal(SantaSwapMessages.WouldNotWork, Assert.Single(await ApiErrors.MessagesAsync(accepted)));
        Assert.Equal("pia", await MyMatchAsync(_andi));
    }

    [Fact]
    public async Task A_swap_that_would_have_two_people_buying_for_each_other_is_refused()
    {
        // Andi buys for Pia, who buys for Mika: swapped, Mika and Pia would have each other.
        await StoreDrawAsync(
            [("andi", "pia"), ("pia", "mika"), ("mika", "bea"), ("bea", "dex"), ("dex", "dana"), ("dana", "toni"), ("toni", "andi")]);

        await AskAsync(_andi, "mika");

        Assert.Equal(HttpStatusCode.Conflict, (await AnswerAsync(_mika, "accept")).StatusCode);
        Assert.Equal("pia", await MyMatchAsync(_andi));
    }

    [Theory]
    [InlineData("pia", SantaSwapMessages.YourOwnMatch)]
    [InlineData("andi", SantaSwapMessages.Yourself)]
    [InlineData("nova", SantaSwapMessages.NotInTheDraw)] // invited only
    public async Task Asking_the_wrong_person_is_refused_with_the_reason(string recipient, string reason)
    {
        var response = await AskAsync(_andi, recipient);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal(reason, Assert.Single(await ApiErrors.MessagesAsync(response)));
        Assert.DoesNotContain(recipient, (await MySwapsAsync(_andi)).CanAsk);
    }

    [Fact]
    public async Task One_request_at_a_time_and_not_back_to_someone_who_already_asked()
    {
        await AskAsync(_andi, "mika");

        var second = await AskAsync(_andi, "dana");
        var back = await AskAsync(_mika, "andi");

        Assert.Equal(SantaSwapMessages.AlreadyAsked, Assert.Single(await ApiErrors.MessagesAsync(second)));
        Assert.Equal(SantaSwapMessages.TheyAskedFirst, Assert.Single(await ApiErrors.MessagesAsync(back)));
    }

    [Fact]
    public async Task Only_the_person_asked_can_answer_and_only_the_sender_can_cancel()
    {
        await AskAsync(_andi, "mika");
        var id = (await MySwapsAsync(_andi)).Outgoing!.Id;

        Assert.Equal(HttpStatusCode.NotFound, (await _andi.PostAsync($"{Swaps}/{id}/accept", null)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _andi.PostAsync($"{Swaps}/{id}/decline", null)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _mika.DeleteAsync($"{Swaps}/{id}")).StatusCode);

        Assert.Equal(HttpStatusCode.OK, (await _andi.DeleteAsync($"{Swaps}/{id}")).StatusCode);
        Assert.Empty((await MySwapsAsync(_mika)).Incoming);
    }

    [Fact]
    public async Task A_redraw_clears_every_request()
    {
        await AskAsync(_andi, "mika");

        await _andi.PostAsync("/api/admin/secret-santa/draw", null);

        Assert.Null((await MySwapsAsync(_andi)).Outgoing);
        Assert.Empty((await MySwapsAsync(_mika)).Incoming);
    }

    [Theory]
    [InlineData(SecretSantaState.NotDrawn)]
    [InlineData(SecretSantaState.Revealed)]
    public async Task Swaps_are_closed_unless_the_names_are_drawn_and_still_secret(SecretSantaState state)
    {
        await AskAsync(_andi, "mika");
        var id = (await MySwapsAsync(_andi)).Outgoing!.Id;
        await factory.ChangePartyAsync(party => party.SecretSantaState = state);

        Assert.Empty((await MySwapsAsync(_andi)).CanAsk);
        Assert.Equal(HttpStatusCode.Conflict, (await AskAsync(_andi, "dana")).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await _mika.PostAsync($"{Swaps}/{id}/accept", null)).StatusCode);
    }
}