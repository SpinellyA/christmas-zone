using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Tab;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Potluck;

/// <summary>
/// <c>POST /api/potluck/seats/{id}/claim</c> (signed in): you take an open seat, optionally waiving it (you cover it) and
/// setting its real price. One person per seat: if someone got there first it's a 409 and the seat stays theirs.
/// 409 while the tab is locked. Answers with the seat as it is now.
/// </summary>
public sealed class ClaimSeatEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<ClaimRequest, PotluckSlotResponse>
{
    public override void Configure()
    {
        Post("/api/potluck/seats/{id}/claim");
    }

    public override async Task HandleAsync(ClaimRequest request, CancellationToken ct)
    {
        if (await TabLock.IsLockedAsync(db, ct))
        {
            ThrowError(TabLock.LockedMessage, StatusCodes.Status409Conflict);
        }

        var mySlug = SignedInFriend.SlugOf(User);
        var myId = await db.Participants.Where(person => person.Slug == mySlug).Select(person => person.Id).FirstAsync(ct);
        var price = request.Price;

        // One UPDATE that only matches an open seat, so two friends tapping at once can't both get it.
        var claimed = await db.PotluckSlots
            .Where(slot => slot.Id == request.Id && slot.ClaimedById == null)
            .ExecuteUpdateAsync(slot => slot
                .SetProperty(seat => seat.ClaimedById, myId)
                .SetProperty(seat => seat.Waived, request.Waive)
                .SetProperty(seat => seat.Price, seat => price ?? seat.Price), ct);

        if (claimed == 0)
        {
            if (!await db.PotluckSlots.AnyAsync(slot => slot.Id == request.Id, ct))
            {
                await Send.NotFoundAsync(ct);
                return;
            }

            ThrowError(PotluckMessages.AlreadyClaimed, StatusCodes.Status409Conflict);
        }

        // It's saved, so tell the other friends' open pages even if this caller has already hung up (hence no ct).
        await live.PotluckChangedAsync(request.Id, CancellationToken.None);
        await live.TabChangedAsync(CancellationToken.None);

        await Send.OkAsync(await db.PotluckSlots.Where(slot => slot.Id == request.Id).Select(PotluckSlotResponse.FromSlot).FirstAsync(ct), ct);
    }
}
