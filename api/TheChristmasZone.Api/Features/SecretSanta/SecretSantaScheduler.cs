namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// A background job that runs the automatic Secret Santa (<see cref="SecretSantaAutopilot"/>) when the API starts and then
/// every <see cref="SecretSantaSettings.CheckEvery"/> (half a minute). Each check is idempotent and its progress is in
/// the database, so restarting the API never draws twice. A failed check is logged and tried again next time.
/// </summary>
public sealed class SecretSantaScheduler(
    IServiceScopeFactory scopes,
    SecretSantaSettings settings,
    TimeProvider clock,
    ILogger<SecretSantaScheduler> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!settings.IsEnabled)
        {
            return;
        }

        using var timer = new PeriodicTimer(settings.CheckEvery, clock);
        try
        {
            do
            {
                await CheckOnceAsync(stoppingToken);
            }
            while (await timer.WaitForNextTickAsync(stoppingToken));
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // The API is shutting down.
        }
    }

    private async Task CheckOnceAsync(CancellationToken ct)
    {
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            await scope.ServiceProvider.GetRequiredService<SecretSantaAutopilot>().RunOnceAsync(ct);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            logger.LogError(exception, "The automatic Secret Santa check failed; it runs again shortly.");
        }
    }
}
