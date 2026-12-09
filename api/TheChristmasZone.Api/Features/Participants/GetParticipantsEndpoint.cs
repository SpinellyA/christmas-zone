using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.FriendLocations;

namespace TheChristmasZone.Api.Features.Participants;

/// <summary>
/// <c>GET /api/participants</c> (public): the guest list, joined and invited alike, in the order they were invited.
/// Each one has a <c>status</c>, so the page can show joined friends normally and invited ones greyed out.
/// Only the public profile is sent (see <see cref="ParticipantResponse"/>): never codes, invite links or exact pins.
/// </summary>
public sealed class GetParticipantsEndpoint(PartyDbContext db, LocationBlur blur) : EndpointWithoutRequest<List<ParticipantResponse>>
{
    public override void Configure()
    {
        Get("/api/participants");
        AllowAnonymous();
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var rows = await db.Participants
            .OrderBy(participant => participant.Id)
            .Select(ParticipantRow.FromParticipant)
            .ToListAsync(ct);

        await Send.OkAsync(rows.Select(row => row.ToResponse(blur)).ToList(), ct);
    }
}
