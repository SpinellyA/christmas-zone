using System.Net;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;

namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>
/// In-memory test requests have no client IP, so they would all share one rate-limit bucket.
/// This runs first in the test API only and takes the caller's IP from the <see cref="HeaderName"/> header,
/// so each test client counts as its own caller. The real API never reads this header.
/// </summary>
public sealed class TestClientIpStartupFilter : IStartupFilter
{
    public const string HeaderName = "X-Test-Client-Ip";

    public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
    {
        app.Use(async (context, nextMiddleware) =>
        {
            if (IPAddress.TryParse(context.Request.Headers[HeaderName], out var ip))
            {
                context.Connection.RemoteIpAddress = ip;
            }

            await nextMiddleware();
        });
        next(app);
    };
}
