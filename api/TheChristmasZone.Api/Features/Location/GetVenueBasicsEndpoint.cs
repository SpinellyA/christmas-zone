using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Location;

/// <summary><c>GET /api/venue/basics</c>: public. The landing page, player cards and the TV show the venue's name and area.</summary>
public sealed class GetVenueBasicsEndpoint(PartyDbContext db) : EndpointWithoutRequest<VenueBasicsResponse>
{
    public override void Configure()
    {
        Get("/api/venue/basics");
        AllowAnonymous();
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var basics = await db.Venues
            .Select(venue => new VenueBasicsResponse(venue.Name, venue.Address))
            .FirstOrDefaultAsync(ct);

        if (basics is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await Send.OkAsync(basics, ct);
    }
}
