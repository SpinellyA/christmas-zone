using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>POST /api/secret-santa/swaps</c> (signed in): asks another friend to swap matches. Refused only for reasons the
/// sender already knows. When the swap couldn't work for a reason they don't know, it's sent all the same and only the
/// person asked finds out: telling the sender would hint at who their Secret Santa is.
/// </summary>
public sealed class AskForSwapEndpoint(PartyDbContext db, PartyBroadcaster live)
    : Endpoint<AskForSwapRequest, SantaSwapsResponse>
{
    public override void Configure()
    {
        Post("/api/secret-santa/swaps");
    }

    public override async Task HandleAsync(AskForSwapRequest request, CancellationToken ct)
    {
        var mySlug = SignedInFriend.SlugOf(User);

        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await SantaDrawLock.TakeAsync(db, ct);
        if (await ReasonToRefuseAsync(mySlug, request.RecipientSlug, ct) is { } reason)
        {
            ThrowError(reason, StatusCodes.Status409Conflict);
        }

        // An answered request of mine makes way for the new one.
        await db.SantaSwapRequests.Where(swap => swap.Sender.Slug == mySlug).ExecuteDeleteAsync(ct);
        db.SantaSwapRequests.Add(new SantaSwapRequest
        {
            Sender = await db.Participants.SingleAsync(person => person.Slug == mySlug, ct),
            Recipient = await db.Participants.SingleAsync(person => person.Slug == request.RecipientSlug, ct)
        });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);

        await live.SecretSantaChangedAsync(CancellationToken.None);
        await Send.OkAsync(await SantaSwapReader.ReadAsync(db, mySlug, ct), ct);
    }

    private async Task<string?> ReasonToRefuseAsync(string mySlug, string recipientSlug, CancellationToken ct)
    {
        if (!await SantaSwapReader.AreSwapsOpenAsync(db, ct))
        {
            return SantaSwapMessages.NotNow;
        }

        if (mySlug == recipientSlug)
        {
            return SantaSwapMessages.Yourself;
        }

        var pairs = await SantaSwapReader.PairsAsync(db, ct);
        var mine = pairs.SingleOrDefault(pair => pair.GiverSlug == mySlug);
        if (mine is null || pairs.All(pair => pair.GiverSlug != recipientSlug))
        {
            return SantaSwapMessages.NotInTheDraw;
        }

        if (mine.ReceiverSlug == recipientSlug)
        {
            return SantaSwapMessages.YourOwnMatch;
        }

        var pending = db.SantaSwapRequests.Where(swap => swap.Status == SantaSwapStatus.Pending);
        if (await pending.AnyAsync(swap => swap.Sender.Slug == mySlug, ct))
        {
            return SantaSwapMessages.AlreadyAsked;
        }

        return await pending.AnyAsync(swap => swap.Sender.Slug == recipientSlug && swap.Recipient.Slug == mySlug, ct)
            ? SantaSwapMessages.TheyAskedFirst
            : null;
    }
}
