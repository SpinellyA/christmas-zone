using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Location;

public sealed class GetVenueEndpoint(PartyDbContext db) : EndpointWithoutRequest<VenueResponse>
{
    public override void Configure()
    {
        Get("/api/venue");
        // No AllowAnonymous(): only signed-in friends (a valid session token) get this.
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var venue = await db.Venues
            .Select(venue => new VenueResponse(
                venue.Name,
                venue.Address,
                venue.HostContact,
                venue.Arrival,
                venue.Parking,
                venue.RideHailing,
                venue.Commute,
                venue.GoingHome,
                venue.NeedARide))
            .FirstOrDefaultAsync(ct);

        if (venue is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await Send.OkAsync(venue, ct);
    }
}
