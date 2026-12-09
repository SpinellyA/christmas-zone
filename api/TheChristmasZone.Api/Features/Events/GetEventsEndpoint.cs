using FastEndpoints;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// <c>GET /api/events</c> (public): the whole program in start order, with real times. Signed-in friends and the TV
/// also get each event's results and bracket; the public (the landing page's lineup) gets null for those.
/// </summary>
public sealed class GetEventsEndpoint(PartyDbContext db) : EndpointWithoutRequest<List<EventResponse>>
{
    public override void Configure()
    {
        Get("/api/events");
        AllowAnonymous();
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await EventReader.ReadAsync(db, slug: null, PartyViewer.IsFriendOrPartyScreen(User), ct), ct);
}
