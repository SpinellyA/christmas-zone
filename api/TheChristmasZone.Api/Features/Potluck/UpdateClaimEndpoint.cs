using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Tab;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Potluck;

/// <summary>
/// <c>PUT /api/potluck/seats/{id}/claim</c> (signed in): change your own claim: waive it or not, and (with a price) what
/// it really cost. Someone else's seat (or an open one) is a 403; 409 while the tab is locked.
/// </summary>
public sealed class UpdateClaimEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<ClaimRequest, PotluckSlotResponse>
{
    public override void Configure()
    {
        Put("/api/potluck/seats/{id}/claim");
    }

    public override async Task HandleAsync(ClaimRequest request, CancellationToken ct)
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

        seat.Waived = request.Waive;
        seat.Price = request.Price ?? seat.Price;
        await db.SaveChangesAsync(ct);
        // Saved, so tell the other friends' open pages even if this caller has already hung up (hence no ct).
        await live.PotluckChangedAsync(seat.Id, CancellationToken.None);
        await live.TabChangedAsync(CancellationToken.None);

        await Send.OkAsync(await db.PotluckSlots.Where(slot => slot.Id == seat.Id).Select(PotluckSlotResponse.FromSlot).FirstAsync(ct), ct);
    }
}
