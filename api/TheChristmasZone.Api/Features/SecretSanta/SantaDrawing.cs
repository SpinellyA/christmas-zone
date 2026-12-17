using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// Draws the names on the server as one ring through everyone who has joined (<see cref="SecretSantaDraw"/>), replacing
/// any earlier draw, and sets the state to Drawn, which locks wishlists. Shared by the Host's "draw now" and the
/// automatic draw at the draw date. Never touches a revealed circle.
/// </summary>
public static class SantaDrawing
{
    public static async Task<SantaDrawOutcome> DrawAsync(PartyDbContext db, Random random, CancellationToken ct)
    {
        var party = await db.PartyDetails.SingleAsync(ct);
        if (party.SecretSantaState == SecretSantaState.Revealed)
        {
            return SantaDrawOutcome.AlreadyRevealed;
        }

        // Only people who have joined: an invite nobody has used yet can't buy (or get) a gift.
        var participantsBySlug = await db.Participants
            .Where(person => person.Status == ParticipantStatus.Joined)
            .ToDictionaryAsync(person => person.Slug, ct);
        if (participantsBySlug.Count < SecretSantaDraw.MinimumPeople)
        {
            return SantaDrawOutcome.NotEnoughPeople;
        }

        var ring = SecretSantaDraw.DrawRing(participantsBySlug.Keys.ToList(), random);

        // The old pairs go first, in the same transaction, because a giver (or receiver) can only appear once.
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await SantaDrawLock.TakeAsync(db, ct);
        await db.SantaPairings.ExecuteDeleteAsync(ct);
        await db.SantaSwapRequests.ExecuteDeleteAsync(ct); // they were about the old matches
        db.SantaPairings.AddRange(ring.Select(pair => new SantaPairing
        {
            Giver = participantsBySlug[pair.GiverSlug],
            Receiver = participantsBySlug[pair.ReceiverSlug]
        }));
        party.SecretSantaState = SecretSantaState.Drawn;
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return SantaDrawOutcome.Drawn;
    }
}
