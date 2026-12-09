using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>
/// <c>GET /api/admin/locations</c> (Host only): everyone on the guest list, in invite order, with their exact pin and the
/// blurred spot the public sees. The only read route that sends an exact pin.
/// </summary>
public sealed class GetLocationsEndpoint(PartyDbContext db, LocationBlur blur)
    : EndpointWithoutRequest<List<AdminLocationResponse>>
{
    public override void Configure()
    {
        Get("/api/admin/locations");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var rows = await db.Participants
            .OrderBy(participant => participant.Id)
            .Select(ParticipantRow.FromParticipant)
            .ToListAsync(ct);

        await Send.OkAsync(rows.Select(row => AdminLocationResponse.From(row, blur)).ToList(), ct);
    }
}
