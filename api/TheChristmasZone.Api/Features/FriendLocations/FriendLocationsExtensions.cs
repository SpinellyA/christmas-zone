namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>Friend locations, set up in one place for Program.cs.</summary>
public static class FriendLocationsExtensions
{
    /// <summary>Reads <c>Locations:BlurSecret</c> now, so a missing secret stops the API at startup, not on the first request.</summary>
    public static IServiceCollection AddFriendLocations(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSingleton(LocationSettings.From(configuration));
        services.AddSingleton<LocationBlur>();
        return services;
    }
}
