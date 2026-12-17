using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>DELETE /api/secret-santa/swaps/{id}</c> (signed in): takes back your own request, or clears it once it was turned
/// down. 404 if it isn't yours or the swap already happened.
/// </summary>
public sealed class CancelSwapEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<SwapIdRequest, SantaSwapsResponse>
{
    public override void Configure()
    {
        Delete("/api/secret-santa/swaps/{id}");
    }

    public override async Task HandleAsync(SwapIdRequest request, CancellationToken ct)
    {
        var mySlug = SignedInFriend.SlugOf(User);
        var removed = await db.SantaSwapRequests
            .Where(swap => swap.Id == request.Id && swap.Sender.Slug == mySlug && swap.Status != SantaSwapStatus.Accepted)
            .ExecuteDeleteAsync(ct);
        if (removed == 0)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await live.SecretSantaChangedAsync(CancellationToken.None);
        await Send.OkAsync(await SantaSwapReader.ReadAsync(db, mySlug, ct), ct);
    }
}
