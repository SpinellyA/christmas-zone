using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.FriendLocations;

namespace TheChristmasZone.Api.Features.Participants;

public sealed class GetParticipantBySlugEndpoint(PartyDbContext db, LocationBlur blur)
    : Endpoint<GetParticipantBySlugRequest, ParticipantResponse>
{
    public override void Configure()
    {
        Get("/api/participants/{slug}");
        AllowAnonymous();
    }

    public override async Task HandleAsync(GetParticipantBySlugRequest request, CancellationToken ct)
    {
        // Slugs are stored lowercase, so "Mika" and "mika" find the same person.
        var slug = request.Slug.ToLowerInvariant();

        var row = await db.Participants
            .Where(participant => participant.Slug == slug)
            .Select(ParticipantRow.FromParticipant)
            .FirstOrDefaultAsync(ct);

        if (row is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await Send.OkAsync(row.ToResponse(blur), ct);
    }
}
