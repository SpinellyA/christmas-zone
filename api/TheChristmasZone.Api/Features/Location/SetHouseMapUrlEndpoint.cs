using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Location;

/// <summary><c>PUT /api/admin/venue/house-map-url</c> (Host): the house's map link on the Location page.</summary>
public sealed class SetHouseMapUrlEndpoint(PartyDbContext db) : Endpoint<SetHouseMapUrlRequest>
{
    public override void Configure()
    {
        Put("/api/admin/venue/house-map-url");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(SetHouseMapUrlRequest request, CancellationToken ct)
    {
        var venue = await db.Venues.SingleAsync(ct);
        venue.HouseMapUrl = string.IsNullOrWhiteSpace(request.HouseMapUrl) ? null : request.HouseMapUrl.Trim();
        await db.SaveChangesAsync(ct);

        await Send.NoContentAsync(ct);
    }
}