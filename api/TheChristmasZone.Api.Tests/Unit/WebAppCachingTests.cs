using TheChristmasZone.Api.Shared.WebApp;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>Hashed files are kept for a year; pages and everything else are checked on every visit.</summary>
public sealed class WebAppCachingTests
{
    [Theory]
    [InlineData("_app/immutable/entry/start.abc123.js")]
    [InlineData("/_app/immutable/assets/app.def456.css")]
    public void Hashed_files_are_kept_forever(string file) =>
        Assert.Equal("public, max-age=31536000, immutable", WebAppCaching.CacheControlFor(file));

    [Theory]
    [InlineData("index.html")]
    [InlineData("/participants/index.html")]
    [InlineData("200.html")]
    [InlineData("_app/version.json")]
    [InlineData("favicon.svg")]
    public void Pages_and_unhashed_files_are_checked_every_time(string file) =>
        Assert.Equal("no-cache", WebAppCaching.CacheControlFor(file));
}
