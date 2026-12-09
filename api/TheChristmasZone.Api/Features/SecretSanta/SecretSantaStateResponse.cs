using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>Where the draw is. Says nothing about who has whom.</summary>
/// <param name="State">"NotDrawn", "Drawn" or "Revealed".</param>
/// <param name="DrawAt">When the server draws the names automatically (and wishlists lock).</param>
/// <param name="DrawBlockedReason">
/// Why the draw date has passed but nothing was drawn (fewer than three joined people); null otherwise. The server keeps
/// trying, so it draws as soon as there are enough.
/// </param>
/// <param name="WishlistsLocked">True once the names are drawn.</param>
public sealed record SecretSantaStateResponse(
    SecretSantaState State,
    DateTimeOffset DrawAt,
    string? DrawBlockedReason,
    bool WishlistsLocked)
{
    public const string BlockedNeedsThree =
        "The draw date has passed, but the draw needs at least 3 people who have joined. It runs as soon as there are 3.";

    /// <summary>The state as it is now (by the server's clock).</summary>
    public static async Task<SecretSantaStateResponse> ReadAsync(PartyDbContext db, TimeProvider clock, CancellationToken ct)
    {
        var party = await db.PartyDetails
            .Select(details => new { details.SecretSantaState, details.SecretSantaDrawOn })
            .SingleAsync(ct);
        var joined = await db.Participants.CountAsync(person => person.Status == ParticipantStatus.Joined, ct);

        var blocked = party.SecretSantaState == SecretSantaState.NotDrawn
            && clock.GetUtcNow() >= party.SecretSantaDrawOn
            && joined < SecretSantaDraw.MinimumPeople;

        return new SecretSantaStateResponse(
            party.SecretSantaState,
            party.SecretSantaDrawOn,
            blocked ? BlockedNeedsThree : null,
            WishlistLock.IsLocked(party.SecretSantaState));
    }
}
