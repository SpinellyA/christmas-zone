namespace TheChristmasZone.Api.Shared.WebApp;

/// <summary>How long browsers may keep each file of the built site.</summary>
public static class WebAppCaching
{
    /// <summary>
    /// Files under <c>_app/immutable/</c> have a content hash in their name: a new build makes new names, so browsers
    /// may keep them for a year without asking again.
    /// </summary>
    public const string Forever = "public, max-age=31536000, immutable";

    /// <summary>Everything else (the HTML pages above all): ask every time, so a deploy shows up straight away.</summary>
    public const string AskEveryTime = "no-cache";

    /// <param name="servedFile">The file's path relative to the site folder, with <c>/</c> (e.g. <c>_app/immutable/x.js</c>).</param>
    public static string CacheControlFor(string servedFile) =>
        servedFile.TrimStart('/').StartsWith("_app/immutable/", StringComparison.Ordinal) ? Forever : AskEveryTime;
}
