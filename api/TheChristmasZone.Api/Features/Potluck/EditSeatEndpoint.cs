using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Tab;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Potluck;

/// <summary>
/// <c>PUT /api/admin/potluck/seats/{id}</c> (Host): edits any seat's category, label and price. The claim and waiver stay
/// the claimer's. Changing a claimed seat's price while the tab is locked is a 409.
/// </summary>
public sealed class EditSeatEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<SeatRequest, PotluckSlotResponse>
{
    public override void Configure()
    {
        Put("/api/admin/potluck/seats/{id}");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(SeatRequest request, CancellationToken ct)
    {
        var seat = await db.PotluckSlots.FirstOrDefaultAsync(slot => slot.Id == request.Id, ct);
        if (seat is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        if (seat.ClaimedById is not null && seat.Price != request.Price && await TabLock.IsLockedAsync(db, ct))
        {
            ThrowError(TabLock.LockedMessage, StatusCodes.Status409Conflict);
        }

        seat.Category = request.Category;
        seat.Label = request.Label.Trim();
        seat.Price = request.Price;
        await db.SaveChangesAsync(ct);
        // Saved, so tell the friends' open pages even if the Host hangs up (hence no ct).
        await live.PotluckChangedAsync(seat.Id, CancellationToken.None);
        await live.TabChangedAsync(CancellationToken.None);

        await Send.OkAsync(await db.PotluckSlots.Where(slot => slot.Id == seat.Id).Select(PotluckSlotResponse.FromSlot).FirstAsync(ct), ct);
    }
}
