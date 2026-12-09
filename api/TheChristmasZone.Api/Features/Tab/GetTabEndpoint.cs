using FastEndpoints;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.FriendLocations;

namespace TheChristmasZone.Api.Features.Tab;

/// <summary>
/// <c>GET /api/tab</c> (signed-in friends only): the shared bill. Money is private to the group: never public, and the
/// TV's display session gets a 403 like any route it isn't given.
/// </summary>
public sealed class GetTabEndpoint(PartyDbContext db, LocationBlur blur) : EndpointWithoutRequest<TabResponse>
{
    public override void Configure()
    {
        Get("/api/tab");
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync((await TabReader.ReadAsync(db, ct)).ToResponse(blur), ct);
}
