using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Invites;

/// <summary><c>GET /api/admin/invites</c> (Host): everyone on the guest list with their status and link, in invite order. No codes.</summary>
public sealed class ListInvitesEndpoint(PartyDbContext db) : EndpointWithoutRequest<List<InviteSummaryResponse>>
{
    public override void Configure()
    {
        Get("/api/admin/invites");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var invites = await db.Participants
            .OrderBy(participant => participant.Id)
            .Select(InviteSummaryResponse.FromParticipant)
            .ToListAsync(ct);

        await Send.OkAsync(invites, ct);
    }
}
