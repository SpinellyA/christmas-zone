using FastEndpoints;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// <c>GET /api/events/{slug}</c> (public): one event, or 404. Results and bracket only for signed-in friends and the TV.
/// </summary>
public sealed class GetEventBySlugEndpoint(PartyDbContext db) : Endpoint<EventSlugRequest, EventResponse>
{
    public override void Configure()
    {
        Get("/api/events/{slug}");
        AllowAnonymous();
    }

    public override async Task HandleAsync(EventSlugRequest request, CancellationToken ct)
    {
        var partyEvent = await EventReader.ReadOneAsync(
            db, request.Slug.ToLowerInvariant(), PartyViewer.IsFriendOrPartyScreen(User), ct);
        if (partyEvent is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await Send.OkAsync(partyEvent, ct);
    }
}
