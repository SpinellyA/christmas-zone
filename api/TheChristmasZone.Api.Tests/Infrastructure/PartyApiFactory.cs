using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.SignalR.Client;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Admin;
using TheChristmasZone.Api.Features.FriendLocations;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Party;
using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Tests.TestData;
using Testcontainers.PostgreSql;

namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>
/// Starts a throwaway PostgreSQL in Docker (Testcontainers), then the real API in memory pointed at it.
/// On startup the API migrates and seeds the database exactly as it does in development, and creates the Host (Andi)
/// from the Host settings. Then <see cref="TestParty"/> adds the rest of the test guest list and their data.
/// Everyone's code is <see cref="TestFriends.Code"/>.
/// </summary>
public sealed class PartyApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    /// <summary>A signing key for the tests only.</summary>
    public const string TestSigningKey = "tests-only-signing-key-0123456789-abcdefghijklmnop";

    /// <summary>Everyone's code in the tests (see <see cref="TestFriends.Code"/>).</summary>
    public const string TestCode = TestFriends.Code;

    // Tags to sign in with: Mika is an ordinary friend, Andi is the Host.
    public const string Mika = "Mika";
    public const string Andi = "Andi";

    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();
    private int _nextClientNumber;

    public async Task InitializeAsync()
    {
        await _postgres.StartAsync();

        // Reading Server boots the API, which runs the migrations, the seeder and the Host bootstrap.
        _ = Server;

        await using var db = CreateDbContext();
        await TestParty.AddAsync(db, new CodeHasher());
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        await base.DisposeAsync();
        await _postgres.DisposeAsync();
    }

    /// <summary>A database context on the test database, for checking or changing rows directly.</summary>
    public PartyDbContext CreateDbContext() =>
        new(new DbContextOptionsBuilder<PartyDbContext>().UseNpgsql(_postgres.GetConnectionString()).Options);

    /// <summary>Signs in through <c>POST /api/session</c> (tag + code) and returns a client that sends the session token.</summary>
    public async Task<HttpClient> CreateSignedInClientAsync(string tag = Mika) =>
        CreateClientWithToken(await SignInAsync(tag));

    /// <summary>Signs in through <c>POST /api/session</c> (tag + code) and returns just the session token.</summary>
    public async Task<string> SignInAsync(string tag = Mika, string code = TestCode)
    {
        var response = await CreateClient().PostAsJsonAsync("/api/session", new CreateSessionRequest(tag, code));
        response.EnsureSuccessStatusCode();
        var session = await response.Content.ReadFromJsonAsync<SessionResponse>(ApiJson.Options);
        return session!.AccessToken;
    }

    /// <summary>A client that sends this session token, as a browser that signed in would.</summary>
    public HttpClient CreateClientWithToken(string accessToken)
    {
        var client = CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        return client;
    }

    /// <summary>
    /// Signs in as the Host, asks for a Party Mode display session (<c>POST /api/admin/display-session</c>) and returns
    /// a client that sends the display token, the way the TV's browser would.
    /// </summary>
    public async Task<HttpClient> CreateDisplayClientAsync() => CreateClientWithToken(await CreateDisplayTokenAsync());

    /// <summary>A Party Mode display token, from the Host's <c>POST /api/admin/display-session</c>.</summary>
    public async Task<string> CreateDisplayTokenAsync()
    {
        var host = await CreateSignedInClientAsync(Andi);
        var response = await host.PostAsync("/api/admin/display-session", null);
        response.EnsureSuccessStatusCode();
        var session = await response.Content.ReadFromJsonAsync<DisplaySessionResponse>(ApiJson.Options);
        return session!.AccessToken;
    }

    /// <summary>
    /// A live-update connection to the hub on the in-memory test server (not started yet). Long polling, because the
    /// test server's handler speaks plain HTTP. With <paramref name="tokenInQueryString"/>, the token goes in
    /// <c>?access_token=</c> the way a browser's WebSocket sends it; otherwise in the Authorization header.
    /// </summary>
    public HubConnection CreateHubConnection(string? accessToken, bool tokenInQueryString = false)
    {
        var route = tokenInQueryString && accessToken is not null
            ? $"{PartyHub.Route}?access_token={Uri.EscapeDataString(accessToken)}"
            : PartyHub.Route;

        return new HubConnectionBuilder()
            .WithUrl(new Uri(Server.BaseAddress, route), options =>
            {
                options.Transports = HttpTransportType.LongPolling;
                options.HttpMessageHandlerFactory = _ => Server.CreateHandler();
                if (!tokenInQueryString && accessToken is not null)
                {
                    options.AccessTokenProvider = () => Task.FromResult<string?>(accessToken);
                }
            })
            .Build();
    }

    /// <summary>Changes the party's one row (e.g. moves the wishlist lock), and returns the old row's values to put back.</summary>
    public async Task<PartyDetailsSnapshot> ChangePartyAsync(Action<PartyDetails> change)
    {
        await using var db = CreateDbContext();
        var party = await db.PartyDetails.SingleAsync();
        var before = PartyDetailsSnapshot.Of(party);
        change(party);
        await db.SaveChangesAsync();
        return before;
    }

    /// <summary>Puts back what <see cref="ChangePartyAsync"/> changed.</summary>
    public async Task RestorePartyAsync(PartyDetailsSnapshot snapshot)
    {
        await using var db = CreateDbContext();
        var party = await db.PartyDetails.SingleAsync();
        snapshot.ApplyTo(party);
        await db.SaveChangesAsync();
    }

    /// <summary>Every client counts as a different caller IP, so rate limits never leak between tests.</summary>
    protected override void ConfigureClient(HttpClient client)
    {
        base.ConfigureClient(client);
        var number = Interlocked.Increment(ref _nextClientNumber);
        client.DefaultRequestHeaders.Add(TestClientIpStartupFilter.HeaderName, $"10.0.{number / 250}.{number % 250 + 1}");
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Party", _postgres.GetConnectionString());
        builder.UseSetting("Database:MigrateOnStartup", "true");
        builder.UseSetting("Auth:JwtSigningKey", TestSigningKey);
        builder.UseSetting($"{LocationSettings.SectionName}:BlurSecret", TestLocations.BlurSecret);
        builder.UseSetting($"{HostSettings.SectionName}:Tag", TestFriends.Andi.Tag);
        builder.UseSetting($"{HostSettings.SectionName}:FullName", TestFriends.Andi.FullName);
        builder.UseSetting($"{HostSettings.SectionName}:Code", TestCode);
        // The automatic Secret Santa stays off, so real-life dates passing can't move the test party.
        builder.UseSetting("SecretSanta:CheckEverySeconds", "0");
        builder.ConfigureServices(services => services.AddSingleton<IStartupFilter, TestClientIpStartupFilter>());
    }
}
