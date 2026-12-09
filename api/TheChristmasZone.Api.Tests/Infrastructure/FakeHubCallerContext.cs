using System.Security.Claims;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.SignalR;

namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>A pretend open hub connection that remembers whether the server closed it.</summary>
public sealed class FakeHubCallerContext(string connectionId) : HubCallerContext
{
    public bool WasClosed { get; private set; }

    public override string ConnectionId => connectionId;
    public override string? UserIdentifier => null;
    public override ClaimsPrincipal? User => null;
    public override IDictionary<object, object?> Items { get; } = new Dictionary<object, object?>();
    public override IFeatureCollection Features { get; } = new FeatureCollection();
    public override CancellationToken ConnectionAborted => CancellationToken.None;

    public override void Abort() => WasClosed = true;
}
