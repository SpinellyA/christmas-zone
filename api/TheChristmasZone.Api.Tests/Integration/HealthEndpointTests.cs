using System.Net;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary><c>GET /health</c>: what the host's health check and the web build's wake-up call read.</summary>
[Collection(ApiCollection.Name)]
public sealed class HealthEndpointTests(PartyApiFactory factory)
{
    [Fact]
    public async Task Health_answers_anyone_with_a_plain_Healthy_after_reaching_the_database()
    {
        var response = await factory.CreateClient().GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        // The web build checks for exactly this text, so a host's "waking up" page can't pass for the API.
        Assert.Equal("Healthy", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Health_answers_a_HEAD_request_so_uptime_monitors_can_ping_it()
    {
        var response = await factory.CreateClient().SendAsync(new HttpRequestMessage(HttpMethod.Head, "/health"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
