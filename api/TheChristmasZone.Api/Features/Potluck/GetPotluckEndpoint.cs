using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Potluck;

/// <summary><c>GET /api/potluck</c> (signed in): every seat at the table, category by category, oldest first.</summary>
public sealed class GetPotluckEndpoint(PartyDbContext db) : EndpointWithoutRequest<List<PotluckSlotResponse>>
{
    public override void Configure()
    {
        Get("/api/potluck");
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var slots = await db.PotluckSlots
            .OrderBy(slot => slot.Position)
            .Select(PotluckSlotResponse.FromSlot)
            .ToListAsync(ct);

        await Send.OkAsync(slots.OrderBy(slot => PotluckCategories.OrderOf(slot.Category)).ToList(), ct);
    }
}
