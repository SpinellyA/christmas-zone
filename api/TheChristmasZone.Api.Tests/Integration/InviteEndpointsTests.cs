using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using SkiaSharp;
using TheChristmasZone.Api.Features.Invites;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.Photos;
using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Tests.Infrastructure;
using TheChristmasZone.Api.Tests.TestData;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// The Host invites people (tag, full name, photo), each gets a 6-digit code shown once and a personal link, and joins
/// by entering the code on the link's page. Each test removes the people it invited.
/// </summary>
[Collection(WritesCollection.Name)]
public sealed class InviteEndpointsTests(PartyApiFactory factory) : IAsyncLifetime
{
    private const string WrongCode = "000000";

    private HttpClient _andi = null!;
    private readonly List<string> _invitedSlugs = [];

    public async Task InitializeAsync() => _andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

    /// <summary>Removes everyone these tests invited, joined or not (the API only takes back unused invites).</summary>
    public async Task DisposeAsync()
    {
        await using var db = factory.CreateDbContext();
        await db.Participants.Where(person => _invitedSlugs.Contains(person.Slug)).ExecuteDeleteAsync();
    }

    private async Task<NewInviteResponse> InviteAsync(string tag, string fullName, byte[]? photo = null)
    {
        var response = await InviteForms.CreateAsync(_andi, tag, fullName, photo);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var invite = (await response.Content.ReadFromJsonAsync<NewInviteResponse>(ApiJson.Options))!;
        _invitedSlugs.Add(invite.Participant.Slug);
        return invite;
    }

    private static string TokenOf(NewInviteResponse invite) => invite.LinkPath[InviteLinks.PathStart.Length..];

    private Task<HttpResponseMessage> JoinAsync(string token, string? code) =>
        factory.CreateClient().PostAsJsonAsync($"/api/invites/{token}/join", new { code });

    private Task<HttpResponseMessage> SignInAsync(string tag, string code) =>
        factory.CreateClient().PostAsJsonAsync("/api/session", new CreateSessionRequest(tag, code));

    [Fact]
    public async Task The_Host_invites_someone_and_sees_their_code_once()
    {
        var photo = TestImages.RedLeftBlueRight(300, 200, SKEncodedImageFormat.Png);

        var invite = await InviteAsync("  Jolly   Jo ", " Jo Jolly ", photo);

        Assert.Equal("jolly-jo", invite.Participant.Slug);
        Assert.Equal("Jolly Jo", invite.Participant.Tag);
        Assert.Equal("Jo Jolly", invite.Participant.FullName);
        Assert.Equal(ParticipantStatus.Invited, invite.Participant.Status);
        Assert.Null(invite.Participant.JoinedAt);
        Assert.Matches(@"^/api/participants/jolly-jo/photo\?v=[0-9a-f]{16}$", invite.Participant.PhotoUrl);
        Assert.Matches("^/invite/[a-z2-9]{16}$", invite.LinkPath);
        Assert.Matches("^[0-9]{6}$", invite.Code);

        // Only the hash is stored.
        await using var db = factory.CreateDbContext();
        var stored = await db.Participants.SingleAsync(person => person.Slug == "jolly-jo");
        Assert.NotEqual(invite.Code, stored.CodeHash);
        Assert.True(new CodeHasher().Verify(stored.CodeHash, invite.Code));

        // The Host's list has them, with the link to copy again, but never the code.
        var listJson = await _andi.GetStringAsync("/api/admin/invites");
        var list = JsonSerializer.Deserialize<List<InviteSummaryResponse>>(listJson, ApiJson.Options)!;
        var listed = Assert.Single(list, entry => entry.Slug == "jolly-jo");
        Assert.Equal(invite.LinkPath, listed.LinkPath);
        Assert.False(listed.IsHost);
        Assert.True(list.Single(entry => entry.Slug == "andi").IsHost);
        Assert.DoesNotContain(invite.Code, listJson);
        Assert.DoesNotContain("\"code", listJson, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Joining_through_the_link_flips_them_to_joined_once_and_signs_them_in()
    {
        var invite = await InviteAsync("Kris", "Kris Kringle");
        var token = TokenOf(invite);

        var wrong = await JoinAsync(token, WrongCode);
        var stillInvited = await factory.CreateClient().GetFromJsonAsync<InvitePageResponse>($"/api/invites/{token}", ApiJson.Options);
        var joined = await JoinAsync(token, invite.Code);
        var session = (await joined.Content.ReadFromJsonAsync<SessionResponse>(ApiJson.Options))!;
        var again = await JoinAsync(token, invite.Code);
        var sessionAgain = (await again.Content.ReadFromJsonAsync<SessionResponse>(ApiJson.Options))!;

        Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);
        Assert.Equal(new InvitePageResponse("Kris", null, ParticipantStatus.Invited), stillInvited);
        Assert.Equal(HttpStatusCode.OK, joined.StatusCode);
        Assert.Equal("kris", session.Viewer.Slug);
        Assert.Equal(ParticipantStatus.Joined, session.Viewer.Status);
        Assert.NotNull(session.Viewer.JoinedAt);
        Assert.False(session.IsHost);
        // The code works every time; the join time stays the first one.
        Assert.Equal(HttpStatusCode.OK, again.StatusCode);
        Assert.Equal(session.Viewer.JoinedAt, sessionAgain.Viewer.JoinedAt);
        // The session is a real one, and tag + code works from now on too.
        Assert.Equal(HttpStatusCode.OK, (await factory.CreateClientWithToken(session.AccessToken).GetAsync("/api/potluck")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await SignInAsync("kris", invite.Code)).StatusCode);
        var page = await factory.CreateClient().GetFromJsonAsync<InvitePageResponse>($"/api/invites/{token}", ApiJson.Options);
        Assert.Equal(ParticipantStatus.Joined, page!.Status);
    }

    [Fact]
    public async Task Signing_in_with_tag_and_code_before_using_the_link_also_counts_as_joining()
    {
        var invite = await InviteAsync("Noel", "Noel Snow");

        var response = await SignInAsync("NOEL", invite.Code);
        var session = (await response.Content.ReadFromJsonAsync<SessionResponse>(ApiJson.Options))!;

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(ParticipantStatus.Joined, session.Viewer.Status);
    }

    [Fact]
    public async Task Wrong_codes_on_the_link_and_on_the_login_share_one_lockout_until_the_Host_resets_it()
    {
        var invite = await InviteAsync("Lockie", "Lockie Lock");
        var token = TokenOf(invite);

        for (var attempt = 1; attempt <= 3; attempt++)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, (await JoinAsync(token, WrongCode)).StatusCode);
        }

        for (var attempt = 1; attempt <= 2; attempt++)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, (await SignInAsync("lockie", WrongCode)).StatusCode);
        }

        var lockedLink = await JoinAsync(token, invite.Code);
        var lockedLogin = await SignInAsync("Lockie", invite.Code);

        Assert.Equal(HttpStatusCode.TooManyRequests, lockedLink.StatusCode);
        Assert.NotNull(lockedLink.Headers.RetryAfter);
        Assert.Equal(HttpStatusCode.TooManyRequests, lockedLogin.StatusCode);

        var reset = await _andi.PostAsync("/api/admin/invites/lockie/code", null);
        var newCode = (await reset.Content.ReadFromJsonAsync<NewCodeResponse>(ApiJson.Options))!;

        Assert.Equal(HttpStatusCode.OK, (await JoinAsync(token, newCode.Code)).StatusCode);
    }

    [Fact]
    public async Task Joining_through_an_unknown_link_is_a_404()
    {
        var response = await JoinAsync("not-a-real-link", PartyApiFactory.TestCode);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Theory]
    [InlineData("Mika")]
    [InlineData("  mIKA ")]
    public async Task A_tag_someone_already_has_is_refused_whatever_the_casing(string tag)
    {
        var response = await InviteForms.CreateAsync(_andi, tag, "Another Mika");

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Contains(TagRules.Taken, await ApiErrors.MessagesAsync(response));
    }

    [Fact]
    public async Task A_badly_shaped_tag_or_a_missing_name_is_a_validation_error()
    {
        var shortTag = await InviteForms.CreateAsync(_andi, "x", "Ex Ample");
        var oddTag = await _andi.PostAsync("/api/admin/invites", InviteForms.Of("Mika!", "Ex Ample"));
        var noTag = await _andi.PostAsync("/api/admin/invites", InviteForms.Of(null, "Ex Ample"));
        var noName = await _andi.PostAsync("/api/admin/invites", InviteForms.Of("Example", "   "));

        Assert.Equal(HttpStatusCode.BadRequest, shortTag.StatusCode);
        Assert.Contains(TagRules.WrongShape, await ApiErrors.MessagesAsync(shortTag));
        Assert.Equal(HttpStatusCode.BadRequest, oddTag.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, noTag.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, noName.StatusCode);
        Assert.Contains(InviteFormValidator<CreateInviteRequest>.FullNameNeeded, await ApiErrors.MessagesAsync(noName));
    }

    [Fact]
    public async Task Tags_that_make_the_same_slug_get_numbered_slugs()
    {
        var first = await InviteAsync("Snow-Man", "Frosty One");
        var second = await InviteAsync("Snow Man", "Frosty Two");

        Assert.Equal("snow-man", first.Participant.Slug);
        Assert.Equal("snow-man-2", second.Participant.Slug);
    }

    [Fact]
    public async Task A_file_that_is_not_a_photo_or_is_too_big_is_refused_and_nobody_is_invited()
    {
        var notAPhoto = await _andi.PostAsync("/api/admin/invites",
            InviteForms.Of("Pixel", "Pixel Pusher", "not really a picture"u8.ToArray()));
        var tooBig = await _andi.PostAsync("/api/admin/invites",
            InviteForms.Of("Pixel", "Pixel Pusher", new byte[PhotoProcessor.MaxUploadBytes + 1]));

        Assert.Equal(HttpStatusCode.BadRequest, notAPhoto.StatusCode);
        Assert.Contains(PhotoProcessor.NotAPhoto, await ApiErrors.MessagesAsync(notAPhoto));
        Assert.Equal(HttpStatusCode.BadRequest, tooBig.StatusCode);
        Assert.Contains(PhotoProcessor.TooBig, await ApiErrors.MessagesAsync(tooBig));
        Assert.Equal(HttpStatusCode.NotFound, (await factory.CreateClient().GetAsync("/api/participants/pixel")).StatusCode);
    }

    [Fact]
    public async Task Editing_changes_the_tag_name_and_photo_but_keeps_the_slug()
    {
        var invite = await InviteAsync("Rudy", "Rudy Red");
        var photo = TestImages.RedLeftBlueRight(64, 64, SKEncodedImageFormat.Jpeg);

        var edited = await _andi.PutAsync("/api/admin/invites/rudy", InviteForms.Of("Rudolph", "Rudolph Red-Nose", photo, "image/jpeg"));
        var summary = (await edited.Content.ReadFromJsonAsync<InviteSummaryResponse>(ApiJson.Options))!;
        var takenTag = await _andi.PutAsync("/api/admin/invites/rudy", InviteForms.Of("mika", "Rudolph Red-Nose"));
        var nobody = await _andi.PutAsync("/api/admin/invites/nobody", InviteForms.Of("Nobody", "No Body"));

        Assert.Equal(HttpStatusCode.OK, edited.StatusCode);
        Assert.Equal(("rudy", "Rudolph", "Rudolph Red-Nose"), (summary.Slug, summary.Tag, summary.FullName));
        Assert.Matches(@"^/api/participants/rudy/photo\?v=[0-9a-f]{16}$", summary.PhotoUrl);
        Assert.Equal(invite.LinkPath, summary.LinkPath);
        Assert.Equal(HttpStatusCode.Conflict, takenTag.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, nobody.StatusCode);
        // Signing in uses the new tag now.
        Assert.Equal(HttpStatusCode.OK, (await SignInAsync("rudolph", invite.Code)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await SignInAsync("rudy", invite.Code)).StatusCode);
    }

    [Fact]
    public async Task An_unused_invite_can_be_taken_back_but_not_someone_who_has_joined()
    {
        var invite = await InviteAsync("Oops", "Wrong Person");

        var removed = await _andi.DeleteAsync("/api/admin/invites/oops");
        var joined = await _andi.DeleteAsync("/api/admin/invites/mika");
        var unknown = await _andi.DeleteAsync("/api/admin/invites/nobody");

        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await factory.CreateClient().GetAsync("/api/participants/oops")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await JoinAsync(TokenOf(invite), invite.Code)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, joined.StatusCode);
        Assert.Contains(DeleteInviteEndpoint.AlreadyJoined, await ApiErrors.MessagesAsync(joined));
        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
    }

    [Fact]
    public async Task The_photo_is_served_publicly_as_a_512_pixel_WebP_without_metadata_and_cached()
    {
        var invite = await InviteAsync("Shutter", "Shutter Bug", TestImages.JpegWithExif(1000, 600, orientation: 1));
        var anyone = factory.CreateClient();

        var response = await anyone.GetAsync(invite.Participant.PhotoUrl);
        var bytes = await response.Content.ReadAsByteArrayAsync();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("image/webp", response.Content.Headers.ContentType?.MediaType);
        using (var codec = SKCodec.Create(new MemoryStream(bytes)))
        {
            Assert.Equal(SKEncodedImageFormat.Webp, codec.EncodedFormat);
            Assert.Equal((512, 512), (codec.Info.Width, codec.Info.Height));
        }

        Assert.DoesNotContain(TestImages.SecretInMetadata, System.Text.Encoding.ASCII.GetString(bytes));
        // With the current ?v=, browsers may keep it for good; the ETag lets them check cheaply otherwise.
        Assert.True(response.Headers.CacheControl!.Public);
        Assert.Equal(TimeSpan.FromDays(365), response.Headers.CacheControl.MaxAge);
        var etag = response.Headers.ETag!;

        var withoutVersion = await anyone.GetAsync("/api/participants/shutter/photo");
        Assert.True(withoutVersion.Headers.CacheControl!.NoCache);

        var recheck = new HttpRequestMessage(HttpMethod.Get, "/api/participants/shutter/photo");
        recheck.Headers.IfNoneMatch.Add(etag);
        Assert.Equal(HttpStatusCode.NotModified, (await anyone.SendAsync(recheck)).StatusCode);
    }
}
