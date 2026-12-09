using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Shared.Hosting;

/// <summary>
/// Part of <c>GET /health</c>: runs a tiny query so the database counts as in use.
/// An uptime ping on /health then keeps both the Render service and the Supabase project awake
/// (free Supabase projects pause after about a week with no activity).
/// </summary>
public sealed class DatabaseHealthCheck(PartyDbContext db) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        try
        {
            await db.Database.ExecuteSqlRawAsync("SELECT 1", cancellationToken);
            return HealthCheckResult.Healthy();
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // The response stays a plain "Unhealthy": no connection details leak to the public.
            return HealthCheckResult.Unhealthy("The database didn't answer.", exception);
        }
    }
}
