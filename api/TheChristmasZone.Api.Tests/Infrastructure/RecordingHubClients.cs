using Microsoft.AspNetCore.SignalR;

namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>Hands out <see cref="RecordingClientProxy"/>s that name their audience, e.g. "group:everyone".</summary>
public sealed class RecordingHubClients(List<SentHubMessage> sent) : IHubClients
{
    private IClientProxy To(string audience) => new RecordingClientProxy(audience, sent);

    public IClientProxy All => To("all");
    public IClientProxy AllExcept(IReadOnlyList<string> excludedConnectionIds) => To("all-except");
    public IClientProxy Client(string connectionId) => To($"client:{connectionId}");
    public IClientProxy Clients(IReadOnlyList<string> connectionIds) => To("clients");
    public IClientProxy Group(string groupName) => To($"group:{groupName}");
    public IClientProxy GroupExcept(string groupName, IReadOnlyList<string> excludedConnectionIds) => To($"group-except:{groupName}");
    public IClientProxy Groups(IReadOnlyList<string> groupNames) => To($"groups:{string.Join(",", groupNames)}");
    public IClientProxy User(string userId) => To($"user:{userId}");
    public IClientProxy Users(IReadOnlyList<string> userIds) => To("users");
}
