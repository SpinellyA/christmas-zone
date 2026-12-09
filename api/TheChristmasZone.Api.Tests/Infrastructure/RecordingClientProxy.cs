using Microsoft.AspNetCore.SignalR;

namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>Stands in for "these connections" in a <see cref="RecordingHubContext"/>: writes down what is sent to them.</summary>
public sealed class RecordingClientProxy(string audience, List<SentHubMessage> sent) : IClientProxy
{
    public Task SendCoreAsync(string method, object?[] args, CancellationToken cancellationToken = default)
    {
        sent.Add(new SentHubMessage(audience, method, args));
        return Task.CompletedTask;
    }
}
