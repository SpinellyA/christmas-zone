namespace TheChristmasZone.Api.Shared.WebApp;

/// <summary>
/// Which file of the built site answers a request, the way Render's static site used to decide:
///
/// <list type="number">
/// <item>The API's own addresses (<c>/api</c>, <c>/hubs</c>, <c>/health</c>) are never the site's: the API answers
/// them, so an unknown <c>/api/...</c> stays the API's 404, never a web page.</item>
/// <item>A file that exists is served as it is (<c>/favicon.svg</c>, <c>/_app/immutable/...</c>).</item>
/// <item>A clean URL: <c>/participants</c> is served <c>participants/index.html</c> (the build's after-build step
/// puts each prerendered page in its own folder), and <c>/</c> is served <c>index.html</c>.</item>
/// <item>A missing file under <c>/_app/</c> is a 404 too (an old script after a deploy must not get a web page).</item>
/// <item>Anything else (<c>/invite/...</c>, <c>/admin</c>, a new player card) gets the app shell, <c>200.html</c>,
/// which then shows the right page in the browser.</item>
/// </list>
/// </summary>
public static class WebAppRouting
{
    /// <summary>The app shell SvelteKit writes for every address that wasn't prerendered.</summary>
    public const string FallbackPage = "200.html";

    private static readonly string[] ApiPrefixes = ["/api", "/hubs", "/health"];

    /// <summary>True for addresses the API itself answers.</summary>
    public static bool IsApiPath(PathString path) =>
        ApiPrefixes.Any(prefix => path.StartsWithSegments(prefix, StringComparison.OrdinalIgnoreCase));

    /// <summary>
    /// The file (relative to the site folder, with <c>/</c>) that answers <paramref name="path"/>, or null when the
    /// site has nothing for it and the API should answer. <paramref name="isFile"/> says whether a file exists.
    /// </summary>
    public static string? FileFor(PathString path, Func<string, bool> isFile)
    {
        if (IsApiPath(path))
        {
            return null;
        }

        var relative = (path.Value ?? string.Empty).Trim('/');
        if (relative.Length > 0 && isFile(relative))
        {
            return relative;
        }

        var cleanUrlPage = relative.Length == 0 ? "index.html" : $"{relative}/index.html";
        if (isFile(cleanUrlPage))
        {
            return cleanUrlPage;
        }

        return path.StartsWithSegments("/_app", StringComparison.OrdinalIgnoreCase) ? null : FallbackPage;
    }
}
