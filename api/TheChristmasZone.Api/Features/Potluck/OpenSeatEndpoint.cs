using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Potluck;

/// <summary>
/// <c>POST /api/potluck/seats</c> (signed in): opens a new seat at the table, e.g. "Lechon" in Mains for ₱6,500.
/// It starts unclaimed (opening isn't claiming). Works while the tab is locked: an open seat isn't on the tab.
/// Answers 201 with the seat.
/// </summary>
public sealed class OpenSeatEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<SeatRequest, PotluckSlotResponse>
{
    public override void Configure()
    {
        Post("/api/potluck/seats");
    }

    public override async Task HandleAsync(SeatRequest request, CancellationToken ct)
    {
        var mySlug = SignedInFriend.SlugOf(User);
        var me = await db.Participants.FirstAsync(person => person.Slug == mySlug, ct);
        var lastPosition = await db.PotluckSlots.MaxAsync(slot => (int?)slot.Position, ct) ?? 0;

        var seat = new PotluckSlot
        {
            Id = Guid.NewGuid(),
            Category = request.Category,
            Label = request.Label.Trim(),
            Price = request.Price,
            Position = lastPosition + 1,
            OpenedBy = me
        };
        db.PotluckSlots.Add(seat);
        await db.SaveChangesAsync(ct);
        // Saved, so tell the other friends' open pages even if this caller has already hung up (hence no ct).
        await live.PotluckChangedAsync(seat.Id, CancellationToken.None);

        var saved = await db.PotluckSlots.Where(slot => slot.Id == seat.Id).Select(PotluckSlotResponse.FromSlot).FirstAsync(ct);
        await Send.ResponseAsync(saved, StatusCodes.Status201Created, ct);
    }
}
