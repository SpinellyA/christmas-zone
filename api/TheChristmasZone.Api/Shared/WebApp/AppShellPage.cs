namespace TheChristmasZone.Api.Shared.WebApp;

/// <summary>
/// Sends the app shell (<c>200.html</c>) for every address the build didn't prerender. The file is read once and kept
/// in memory (it only changes with a new deploy). A player card gets its own link preview tags first (see
/// <see cref="PlayerCardMetaReader"/>); if the database can't answer, the plain shell goes out instead of an error.
/// </summary>
public sealed class AppShellPage(string shellFile, ILogger<AppShellPage> logger)
{
    private readonly Lazy<string> _template = new(() => File.ReadAllText(shellFile));

    public async Task SendAsync(HttpContext context)
    {
        var ct = context.RequestAborted;
        var html = _template.Value;
        if (await TryReadMetaAsync(context, ct) is { } meta)
        {
            html = HeadMetaWriter.WithMeta(html, meta);
        }

        var response = context.Response;
        response.StatusCode = StatusCodes.Status200OK;
        response.ContentType = "text/html; charset=utf-8";
        response.Headers.CacheControl = WebAppCaching.AskEveryTime;
        if (!HttpMethods.IsHead(context.Request.Method))
        {
            await response.WriteAsync(html, ct);
        }
    }

    private async Task<PageMeta?> TryReadMetaAsync(HttpContext context, CancellationToken ct)
    {
        try
        {
            var reader = context.RequestServices.GetRequiredService<PlayerCardMetaReader>();
            return await reader.ReadAsync(context.Request.Path, ct);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            logger.LogWarning(exception, "Couldn't read the link preview for {Path}; sending the plain app shell.",
                context.Request.Path);
            return null;
        }
    }
}
