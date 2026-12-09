using FastEndpoints;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Admin;

/// <summary>
/// <c>GET /api/admin/ping</c>: answers only the Host. It proves the Host policy works before the real
/// Admin routes (recording results, posting announcements) arrive in stage 3.
/// </summary>
public sealed class AdminPingEndpoint : EndpointWithoutRequest<AdminPingResponse>
{
    public override void Configure()
    {
        Get("/api/admin/ping");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var slug = User.FindFirst(PartyClaims.Slug)?.Value ?? "";
        await Send.OkAsync(new AdminPingResponse(slug), ct);
    }
}
