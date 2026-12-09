namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>The automatic Secret Santa (draw at the draw date, reveal at the gift exchange), set up for Program.cs.</summary>
public static class SecretSantaExtensions
{
    public static IServiceCollection AddSecretSantaSchedule(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSingleton(SecretSantaSettings.From(configuration));
        services.AddScoped<SecretSantaAutopilot>();
        services.AddHostedService<SecretSantaScheduler>();
        return services;
    }
}
