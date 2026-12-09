using Microsoft.Extensions.FileProviders;

namespace TheChristmasZone.Api.Shared.WebApp;

/// <summary>
/// Serves the built web app from the API's own address, so the whole site is one service (see ../DEPLOY.md).
/// Only when its folder exists (<see cref="WebAppSettings"/>): on your own machine nothing changes.
/// </summary>
public static class WebAppExtensions
{
    public static IServiceCollection AddWebApp(this IServiceCollection services) =>
        services.AddScoped<PlayerCardMetaReader>();

    /// <summary>
    /// Put this before CORS, sign-in and the rate limits: the site's files need none of them, and the API's own
    /// addresses pass straight through (see <see cref="WebAppRouting"/>).
    /// </summary>
    public static WebApplication UseWebApp(this WebApplication app)
    {
        var settings = WebAppSettings.From(app.Configuration, app.Environment.ContentRootPath);
        if (!settings.IsPresent)
        {
            return app; // only the API (local development: the site runs on `npm run dev`)
        }

        var shellFile = Path.Combine(settings.Folder, WebAppRouting.FallbackPage);
        if (!File.Exists(shellFile))
        {
            throw new InvalidOperationException(
                $"The web app folder '{settings.Folder}' has no {WebAppRouting.FallbackPage}. Copy the whole of "
                + $"web/build there, or point {WebAppSettings.SettingName} at it.");
        }

        var files = new PhysicalFileProvider(settings.Folder);
        var appShell = new AppShellPage(shellFile, app.Services.GetRequiredService<ILogger<AppShellPage>>());
        bool IsFile(string path) => files.GetFileInfo(path) is { Exists: true, IsDirectory: false };

        app.Use(async (context, next) =>
        {
            var method = context.Request.Method;
            var file = HttpMethods.IsGet(method) || HttpMethods.IsHead(method)
                ? WebAppRouting.FileFor(context.Request.Path, IsFile)
                : null;

            if (file is null)
            {
                await next(context); // the API's own address, or nothing on the site: the API answers
            }
            else if (file == WebAppRouting.FallbackPage)
            {
                await appShell.SendAsync(context);
            }
            else
            {
                context.Request.Path = $"/{file}"; // e.g. /participants -> /participants/index.html
                await next(context);
            }
        });

        app.UseStaticFiles(new StaticFileOptions
        {
            FileProvider = files,
            OnPrepareResponse = served => served.Context.Response.Headers.CacheControl =
                WebAppCaching.CacheControlFor(served.Context.Request.Path.Value ?? string.Empty)
        });

        app.Logger.LogInformation("Serving the web app from {Folder}.", settings.Folder);
        return app;
    }
}
