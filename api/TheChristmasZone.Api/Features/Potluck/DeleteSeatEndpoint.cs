using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Tab;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Potluck;

/// <summary>
/// <c>DELETE /api/potluck/seats/{id}</c> (signed in): removes a seat (204). Whoever opened it may, while nobody has
/// claimed it; the Host may remove any seat. Anyone else is a 403. Removing a claimed seat while the tab is locked is a 409.
/// </summary>
public sealed class DeleteSeatEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<SeatIdRequest>
{
    public override void Configure()
    {
        Delete("/api/potluck/seats/{id}");
    }

    public override async Task HandleAsync(SeatIdRequest request, CancellationToken ct)
    {
        var seat = await db.PotluckSlots.Include(slot => slot.OpenedBy).FirstOrDefaultAsync(slot => slot.Id == request.Id, ct);
        if (seat is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var isHost = User.IsInRole(PartyRoles.Host);
        var isUnclaimedOpener = seat.ClaimedById is null && seat.OpenedBy?.Slug == SignedInFriend.SlugOf(User);
        if (!isHost && !isUnclaimedOpener)
        {
            ThrowError(PotluckMessages.CannotDelete, StatusCodes.Status403Forbidden);
        }

        if (seat.ClaimedById is not null && await TabLock.IsLockedAsync(db, ct))
        {
            ThrowError(TabLock.LockedMessage, StatusCodes.Status409Conflict);
        }

        db.PotluckSlots.Remove(seat);
        await db.SaveChangesAsync(ct);
        // Saved, so tell the other friends' open pages even if this caller has already hung up (hence no ct).
        await live.PotluckChangedAsync(seat.Id, CancellationToken.None);
        await live.TabChangedAsync(CancellationToken.None);

        await Send.NoContentAsync(ct);
    }
}
