using System.Text.Json.Serialization;
using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Admin;
using TheChristmasZone.Api.Features.FriendLocations;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Shared.Hosting;
using TheChristmasZone.Api.Shared.Security;
using TheChristmasZone.Api.Shared.WebApp;

const string WebAppCorsPolicy = "WebApp";

var builder = WebApplication.CreateBuilder(args);

// Hosted (Render sets PORT): listen on that port on every interface. Locally there's no PORT and launchSettings decides.
if (HostingPort.ListenUrlFor(builder.Configuration[HostingPort.SettingName]) is { } listenUrl)
{
    builder.WebHost.UseUrls(listenUrl);
}

builder.Services.AddDbContext<PartyDbContext>((services, options) => options
    .UseNpgsql(services.GetRequiredService<IConfiguration>().GetConnectionString("Party")
        ?? throw new InvalidOperationException("Set the 'ConnectionStrings:Party' setting (see api/README.md)."))
    // Fill an empty database with the party's details (no people) after migrations run.
    .UseSeeding((context, _) => PartySeeder.Seed((PartyDbContext)context))
    .UseAsyncSeeding((context, _, ct) => PartySeeder.SeedAsync((PartyDbContext)context, ct)));

// In local development the SvelteKit app runs on another port (5186), so the browser needs permission to call us.
// Hosted, the API serves the site itself (same address), so no origin is needed and Cors:WebAppOrigins can stay empty.
// It reads with GET, writes with POST/PUT/DELETE, and sends its session token in the Authorization header.
// The live-update client (SignalR) also sends X-Requested-With and X-SignalR-User-Agent when it connects.
// No cookies are involved anywhere (the token is a header or, for the hub's WebSocket, ?access_token=),
// so the policy doesn't allow credentials.
var webAppOrigins = builder.Configuration.GetSection("Cors:WebAppOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(cors => cors.AddPolicy(WebAppCorsPolicy, policy => policy
    .WithOrigins(webAppOrigins)
    .WithMethods("GET", "POST", "PUT", "DELETE")
    .WithHeaders("Authorization", "Content-Type", "Accept", "X-Requested-With", "X-SignalR-User-Agent")
    .WithExposedHeaders("Retry-After")));

// Invite-code sign-in, session tokens, the Host policy and the rate limits.
builder.Services.AddPartySecurity(builder.Configuration);
builder.Services.AddFastEndpoints();

// Friend locations: the secret blur that keeps exact home pins off the public site.
builder.Services.AddFriendLocations(builder.Configuration);

// Live updates: the SignalR hub open pages listen to, and the broadcaster endpoints use after a save.
builder.Services.AddPartyLiveUpdates();

// The automatic Secret Santa: draws the names at the draw date and reveals the ring when the gift exchange starts.
builder.Services.AddSecretSantaSchedule(builder.Configuration);

// GET /health answers "Healthy" once the API is up (after migrations): the host's health check and the web build use it.
builder.Services.AddHealthChecks().AddCheck<DatabaseHealthCheck>("database"); // a SELECT 1, so pings keep Supabase awake too

// The built web app, served from the same address when its folder is there (the container); see Shared/WebApp.
builder.Services.AddWebApp();

var app = builder.Build();

await using (var scope = app.Services.CreateAsyncScope())
{
    var db = scope.ServiceProvider.GetRequiredService<PartyDbContext>();
    if (app.Configuration.GetValue<bool>("Database:MigrateOnStartup"))
    {
        await db.Database.MigrateAsync(); // also runs PartySeeder
    }

    // The guest list starts empty: make the first Host from the "Host" settings, if there's no Host yet.
    await HostBootstrap.EnsureHostAsync(
        db,
        scope.ServiceProvider.GetRequiredService<CodeHasher>(),
        HostSettings.From(app.Configuration),
        scope.ServiceProvider.GetRequiredService<TimeProvider>(),
        app.Logger,
        CancellationToken.None);
}

app.UsePartyForwardedHeaders(); // first: the rate limits need the real caller IP behind a proxy
app.UseWebApp(); // the site's pages and files; /api, /hubs and /health pass straight through to the API below
app.UseCors(WebAppCorsPolicy);
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
app.UseFastEndpoints(config =>
{
    // Enums go out (and come in) as their names ("Arrival"), the way the frontend's TypeScript types spell them.
    config.Serializer.Options.Converters.Add(new JsonStringEnumConverter());

    // Every signed-in route needs a friend's session; the TV's display session only gets the routes
    // marked ShownOnPartyScreen. Public routes (AllowAnonymous) skip this.
    config.Endpoints.Configurator = endpoint => endpoint.Policies(PartyPolicies.SignedIn);
});
app.MapPartyHub();
app.MapHealthChecks("/health"); // public; touches the database but only ever answers "Healthy" or "Unhealthy"

app.Run();
