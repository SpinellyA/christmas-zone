namespace TheChristmasZone.Api.Shared.WebApp;

/// <summary>
/// Where the built web app (the SvelteKit site from <c>web/build</c>) lives, so the API can serve it from its own
/// address. In the container it's <c>/app/wwwroot</c>. On your own machine there's no such folder, so the API serves
/// only the API and the site runs on <c>npm run dev</c> as before.
/// </summary>
public sealed record WebAppSettings(string Folder)
{
    /// <summary>The setting (environment variable <c>WebApp__Folder</c>): an absolute path, or one relative to the app.</summary>
    public const string SettingName = "WebApp:Folder";

    /// <summary>Used when the setting is empty: <c>wwwroot</c> next to the API.</summary>
    public const string DefaultFolder = "wwwroot";

    public static WebAppSettings From(IConfiguration configuration, string contentRoot)
    {
        var configured = configuration[SettingName];
        var folder = string.IsNullOrWhiteSpace(configured) ? DefaultFolder : configured.Trim();
        return new WebAppSettings(Path.GetFullPath(Path.Combine(contentRoot, folder)));
    }

    /// <summary>True when there's a built site to serve.</summary>
    public bool IsPresent => Directory.Exists(Folder);
}
