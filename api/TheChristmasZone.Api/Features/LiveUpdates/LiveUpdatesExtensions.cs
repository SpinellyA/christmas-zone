using System.Text.Json.Serialization;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.LiveUpdates;

/// <summary>Live updates (SignalR), set up in one place for Program.cs.</summary>
public static class LiveUpdatesExtensions
{
    public static IServiceCollection AddPartyLiveUpdates(this IServiceCollection services)
    {
        services.AddSignalR()
            // Enums as names ("Breaking"), the same as the API's JSON, so an announcement looks the same either way.
            .AddJsonProtocol(json => json.PayloadSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
        services.AddSingleton<PartyBroadcaster>();
        services.AddSingleton<FriendConnections>();
        return services;
    }

    /// <summary>
    /// Maps the hub. Friends and the TV may connect (the TV only because the hub is marked
    /// <see cref="ShownOnPartyScreen"/>). A connection closes when its token expires.
    /// </summary>
    public static void MapPartyHub(this WebApplication app) =>
        app.MapHub<PartyHub>(PartyHub.Route, options => options.CloseOnAuthenticationExpiration = true)
            .RequireAuthorization(PartyPolicies.SignedIn)
            .WithMetadata(new ShownOnPartyScreen());
}
