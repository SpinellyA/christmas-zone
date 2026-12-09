using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Tab;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Potluck;

/// <summary>
/// <c>DELETE /api/potluck/seats/{id}/claim</c> (signed in): gives your seat back. It's open again (not waived; the price
/// stays). Only your own claim: anyone else's seat (or an open one) is a 403; 409 while the tab is locked.
/// </summary>
public sealed class ReleaseClaimEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<SeatIdRequest, PotluckSlotResponse>
{
    public override void Configure()
    {
        Delete("/api/potluck/seats/{id}/claim");
    }

    public override async Task HandleAsync(SeatIdRequest request, CancellationToken ct)
    {
        var seat = await db.PotluckSlots.Include(slot => slot.ClaimedBy).FirstOrDefaultAsync(slot => slot.Id == request.Id, ct);
        if (seat is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        if (seat.ClaimedBy?.Slug != SignedInFriend.SlugOf(User))
        {
            ThrowError(PotluckMessages.NotYourClaim, StatusCodes.Status403Forbidden);
        }

        if (await TabLock.IsLockedAsync(db, ct))
        {
            ThrowError(TabLock.LockedMessage, StatusCodes.Status409Conflict);
        }

        seat.ClaimedById = null;
        seat.ClaimedBy = null;
        seat.Waived = false;
        await db.SaveChangesAsync(ct);
        // Saved, so tell the other friends' open pages even if this caller has already hung up (hence no ct).
        await live.PotluckChangedAsync(seat.Id, CancellationToken.None);
        await live.TabChangedAsync(CancellationToken.None);

        await Send.OkAsync(await db.PotluckSlots.Where(slot => slot.Id == seat.Id).Select(PotluckSlotResponse.FromSlot).FirstAsync(ct), ct);
    }
}
