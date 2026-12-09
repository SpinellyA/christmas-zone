using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Hosting;

namespace TheChristmasZone.Api.Tests.Unit;

public sealed class DatabaseHealthCheckTests
{
    [Fact]
    public async Task A_database_that_does_not_answer_is_unhealthy()
    {
        // Port 1 on localhost: nothing listens there, so the connection is refused straight away.
        var options = new DbContextOptionsBuilder<PartyDbContext>()
            .UseNpgsql("Host=127.0.0.1;Port=1;Database=none;Username=none;Password=none;Timeout=2")
            .Options;
        await using var db = new PartyDbContext(options);

        var result = await new DatabaseHealthCheck(db).CheckHealthAsync(new HealthCheckContext(), CancellationToken.None);

        Assert.Equal(HealthStatus.Unhealthy, result.Status);
    }
}
