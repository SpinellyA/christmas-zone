using Microsoft.AspNetCore.Http;
using TheChristmasZone.Api.Shared.WebApp;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>Which file of the built site answers an address, and which addresses are always the API's.</summary>
public sealed class WebAppRoutingTests
{
    // What the build folder holds after `npm run build` (the after-build step nests the prerendered pages).
    private static readonly HashSet<string> BuiltFiles =
    [
        "index.html",
        "200.html",
        "favicon.svg",
        "participants/index.html",
        "join/index.html",
        "_app/immutable/entry/start.abc123.js",
        "_app/version.json"
    ];

    private static string? FileFor(string path) => WebAppRouting.FileFor(new PathString(path), BuiltFiles.Contains);

    [Theory]
    [InlineData("/api/does-not-exist")]
    [InlineData("/api/party")]
    [InlineData("/API/party")]
    [InlineData("/api")]
    [InlineData("/hubs/party")]
    [InlineData("/hubs/party/negotiate")]
    [InlineData("/health")]
    public void The_API_answers_its_own_addresses_and_they_never_become_a_web_page(string path)
    {
        Assert.True(WebAppRouting.IsApiPath(new PathString(path)));
        Assert.Null(FileFor(path));
    }

    [Theory]
    [InlineData("/apiary")]
    [InlineData("/healthy")]
    [InlineData("/hubsy")]
    public void Addresses_that_only_start_like_the_API_belong_to_the_site(string path)
    {
        Assert.False(WebAppRouting.IsApiPath(new PathString(path)));
        Assert.Equal(WebAppRouting.FallbackPage, FileFor(path));
    }

    [Theory]
    [InlineData("/favicon.svg", "favicon.svg")]
    [InlineData("/_app/immutable/entry/start.abc123.js", "_app/immutable/entry/start.abc123.js")]
    [InlineData("/index.html", "index.html")]
    public void A_file_that_exists_is_served_as_it_is(string path, string expected) =>
        Assert.Equal(expected, FileFor(path));

    [Theory]
    [InlineData("/", "index.html")]
    [InlineData("", "index.html")]
    [InlineData("/participants", "participants/index.html")]
    [InlineData("/participants/", "participants/index.html")]
    [InlineData("/join", "join/index.html")]
    public void A_clean_url_is_served_its_folders_page(string path, string expected) =>
        Assert.Equal(expected, FileFor(path));

    [Theory]
    [InlineData("/invite/abc")]
    [InlineData("/admin")]
    [InlineData("/admin/events/new")]
    [InlineData("/participants/sky")]
    [InlineData("/tab")]
    public void Every_other_address_gets_the_app_shell(string path) =>
        Assert.Equal(WebAppRouting.FallbackPage, FileFor(path));

    [Theory]
    [InlineData("/_app/immutable/entry/start.old999.js")]
    [InlineData("/_app/missing.json")]
    public void A_missing_script_or_asset_is_not_answered_with_a_web_page(string path) =>
        Assert.Null(FileFor(path));
}
