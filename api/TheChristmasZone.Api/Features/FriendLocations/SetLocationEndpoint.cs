using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>
/// <c>PUT /api/admin/participants/{slug}/location</c> (Host only): drops someone's exact pin, says they live at the TCZ
/// House, or clears both (see <see cref="SetLocationRequest"/>). Answers with their <see cref="AdminLocationResponse"/>.
/// 400 for a body that isn't exactly one of the three shapes or a pin outside Metro Cebu; 404 for an unknown slug.
/// Everyone hears <c>GuestsChanged</c> with just the slug: never a coordinate.
/// </summary>
public sealed class SetLocationEndpoint(PartyDbContext db, LocationBlur blur, PartyBroadcaster live)
    : Endpoint<SetLocationRequest, AdminLocationResponse>
{
    public override void Configure()
    {
        Put("/api/admin/participants/{slug}/location");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(SetLocationRequest request, CancellationToken ct)
    {
        var slug = request.Slug.ToLowerInvariant();
        var participant = await db.Participants.FirstOrDefaultAsync(person => person.Slug == slug, ct);
        if (participant is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        switch (request.Kind())
        {
            case LocationChangeKind.Pin:
                participant.PlaceHomeAt(request.Lat!.Value, request.Lng!.Value);
                break;
            case LocationChangeKind.LivesAtHouse:
                participant.MoveIntoHouse();
                break;
            default:
                participant.ClearHome();
                break;
        }

        await db.SaveChangesAsync(ct);
        // Saved, so the open pages should hear about it even if the Host hangs up (hence no ct).
        await live.GuestsChangedAsync(participant.Slug, CancellationToken.None);

        var row = await db.Participants
            .Where(person => person.Id == participant.Id)
            .Select(ParticipantRow.FromParticipant)
            .SingleAsync(ct);
        await Send.OkAsync(AdminLocationResponse.From(row, blur), ct);
    }
}
