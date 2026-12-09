using System.Globalization;
using System.Threading.RateLimiting;
using FastEndpoints.Security;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.DependencyInjection.Extensions;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.SignIn;

namespace TheChristmasZone.Api.Shared.Security;

/// <summary>Sign-in, session tokens, the Host policy and the rate limits, set up in one place for Program.cs.</summary>
public static class SecurityServiceExtensions
{
    public static IServiceCollection AddPartySecurity(this IServiceCollection services, IConfiguration configuration)
    {
        var settings = AuthSettings.From(configuration);
        services.AddSingleton(settings);

        // Session tokens are JWTs in the "Authorization: Bearer ..." header, signed with our secret key.
        services.AddAuthenticationJwtBearer(
            signing => signing.SigningKey = settings.JwtSigningKey,
            bearer =>
            {
                bearer.TokenValidationParameters.ValidIssuer = AuthSettings.Issuer;
                bearer.TokenValidationParameters.ValidAudience = AuthSettings.Audience;
                bearer.TokenValidationParameters.ValidateIssuer = true;
                bearer.TokenValidationParameters.ValidateAudience = true;
                bearer.Events ??= new JwtBearerEvents();
                bearer.Events.OnMessageReceived = ReadHubTokenFromQueryString;
                bearer.Events.OnTokenValidated = RefuseEndedSessionsAsync;
            });

        services.AddAuthorization(options =>
        {
            // Applied to every signed-in route (Program.cs): a friend, or the TV on the routes it's allowed to read.
            // The resource is the request, which says which route is being called.
            options.AddPolicy(PartyPolicies.SignedIn, policy => policy
                .RequireAuthenticatedUser()
                .RequireAssertion(context =>
                    PartyScreenAccess.Allows(context.User, (context.Resource as HttpContext)?.GetEndpoint())));
            options.AddPolicy(PartyPolicies.Host, policy => policy.RequireRole(PartyRoles.Host));
        });

        // Behind a hosting proxy, read the real caller IP from X-Forwarded-For (only when switched on in settings).
        var forwardedHeaders = ForwardedHeadersSettings.From(configuration);
        services.AddSingleton(forwardedHeaders);
        services.Configure<ForwardedHeadersOptions>(forwardedHeaders.ApplyTo);

        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = (context, _) =>
            {
                if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
                {
                    context.HttpContext.Response.Headers.RetryAfter =
                        ((int)Math.Ceiling(retryAfter.TotalSeconds)).ToString(CultureInfo.InvariantCulture);
                }

                return ValueTask.CompletedTask;
            };
            options.AddPolicy(RateLimitPolicies.SignIn,
                context => PerIpPerMinute(context, RateLimitPolicies.SignInPermitsPerMinute));
            options.AddPolicy(RateLimitPolicies.InviteLookup,
                context => PerIpPerMinute(context, RateLimitPolicies.InviteLookupPermitsPerMinute));
        });

        services.TryAddSingleton(TimeProvider.System);
        services.AddSingleton(LockoutRules.Default);
        services.AddSingleton<SignInLockout>();
        services.AddSingleton<CodeHasher>();
        services.AddScoped<CodeSignIn>();
        services.AddSingleton<SessionTokenIssuer>();
        services.AddMemoryCache();
        services.AddScoped<SessionVersions>();
        services.AddScoped<SessionEnder>();

        return services;
    }

    /// <summary>
    /// Browsers can't add an Authorization header to a WebSocket, so the live-update hub's client sends the token as
    /// <c>?access_token=...</c> instead. Only accepted on the hub's address; every other route needs the header.
    /// </summary>
    private static Task ReadHubTokenFromQueryString(MessageReceivedContext context)
    {
        if (context.HttpContext.Request.Path.StartsWithSegments(PartyHub.Route)
            && context.Request.Query.TryGetValue("access_token", out var token)
            && !string.IsNullOrEmpty(token))
        {
            context.Token = token;
        }

        return Task.CompletedTask;
    }

    /// <summary>
    /// After the signature checks out: a friend's token from before their latest code reset is refused (401).
    /// </summary>
    private static async Task RefuseEndedSessionsAsync(TokenValidatedContext context)
    {
        var versions = context.HttpContext.RequestServices.GetRequiredService<SessionVersions>();
        if (context.Principal is null || !await versions.AcceptsAsync(context.Principal, context.HttpContext.RequestAborted))
        {
            context.Fail("This session has ended. Sign in again with your tag and invite code.");
        }
    }

    /// <summary>
    /// Reads the real caller IP from the proxy's headers when <see cref="ForwardedHeadersSettings.Enabled"/> is on.
    /// It must run before anything that looks at the caller's IP, i.e. first.
    /// </summary>
    public static IApplicationBuilder UsePartyForwardedHeaders(this IApplicationBuilder app)
    {
        var settings = app.ApplicationServices.GetRequiredService<ForwardedHeadersSettings>();
        return settings.Enabled ? app.UseForwardedHeaders() : app;
    }

    /// <summary>
    /// A fixed one-minute window per caller IP. Behind a hosting proxy, switch on <see cref="ForwardedHeadersSettings"/>,
    /// or every caller shares the proxy's IP (see api/README.md).
    /// </summary>
    private static RateLimitPartition<string> PerIpPerMinute(HttpContext context, int permits) =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = permits,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            });
}
