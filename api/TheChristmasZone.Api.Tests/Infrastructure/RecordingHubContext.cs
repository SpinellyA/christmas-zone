using Microsoft.AspNetCore.SignalR;
using TheChristmasZone.Api.Features.LiveUpdates;

namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>A stand-in for the hub's <see cref="IHubContext{THub}"/> that only writes down what would be sent.</summary>
public sealed class RecordingHubContext : IHubContext<PartyHub>
{
    public List<SentHubMessage> Sent { get; } = [];

    public IHubClients Clients => new RecordingHubClients(Sent);

    public IGroupManager Groups => throw new NotSupportedException("The broadcaster never changes groups.");
}
