using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>POST /api/secret-santa/swaps/{id}/accept</c> (signed in): agrees to a swap someone asked you for, and exchanges the
/// two matches. 404 if it isn't waiting for your answer; 409 if it would break the draw (<see cref="SantaSwapRules"/>).
/// </summary>
public sealed class AcceptSwapEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<SwapIdRequest, SantaSwapsResponse>
{
    public override void Configure()
    {
        Post("/api/secret-santa/swaps/{id}/accept");
        Description(route => route.Accepts<SwapIdRequest>());
    }

    public override async Task HandleAsync(SwapIdRequest request, CancellationToken ct)
    {
        var mySlug = SignedInFriend.SlugOf(User);

        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await SantaDrawLock.TakeAsync(db, ct);
        var swap = await db.SantaSwapRequests
            .Include(waiting => waiting.Sender)
            .Include(waiting => waiting.Recipient)
            .SingleOrDefaultAsync(waiting => waiting.Id == request.Id
                && waiting.Recipient.Slug == mySlug
                && waiting.Status == SantaSwapStatus.Pending, ct);
        if (swap is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        if (!await SantaSwapReader.AreSwapsOpenAsync(db, ct))
        {
            ThrowError(SantaSwapMessages.NotNow, StatusCodes.Status409Conflict);
        }

        if (!SantaSwapRules.CanSwap(await SantaSwapReader.PairsAsync(db, ct), swap.Sender.Slug, mySlug))
        {
            ThrowError(SantaSwapMessages.WouldNotWork, StatusCodes.Status409Conflict);
        }

        await ExchangeReceiversAsync(swap.SenderId, swap.RecipientId, ct);
        swap.Status = SantaSwapStatus.Accepted;
        await db.SaveChangesAsync(ct);
        // Anything else these two had going was about the matches they no longer have.
        int[] swappers = [swap.SenderId, swap.RecipientId];
        await db.SantaSwapRequests
            .Where(other => other.Id != swap.Id
                && (swappers.Contains(other.SenderId) || swappers.Contains(other.RecipientId)))
            .ExecuteDeleteAsync(ct);
        await transaction.CommitAsync(ct);

        await live.SecretSantaChangedAsync(CancellationToken.None);
        await Send.OkAsync(await SantaSwapReader.ReadAsync(db, mySlug, ct), ct);
    }

    /// <summary>Takes both pairs out and puts them back crossed, because a receiver can only appear once at any moment.</summary>
    private async Task ExchangeReceiversAsync(int firstId, int secondId, CancellationToken ct)
    {
        var pairs = db.SantaPairings.Where(pairing => pairing.GiverId == firstId || pairing.GiverId == secondId);
        var receiverOf = await pairs.AsNoTracking().ToDictionaryAsync(pairing => pairing.GiverId, pairing => pairing.ReceiverId, ct);

        await pairs.ExecuteDeleteAsync(ct);
        db.SantaPairings.AddRange(
            new SantaPairing { GiverId = firstId, ReceiverId = receiverOf[secondId] },
            new SantaPairing { GiverId = secondId, ReceiverId = receiverOf[firstId] });
    }
}
