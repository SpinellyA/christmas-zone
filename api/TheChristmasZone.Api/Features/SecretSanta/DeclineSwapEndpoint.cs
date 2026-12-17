using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>POST /api/secret-santa/swaps/{id}/decline</c> (signed in): says no to a swap someone asked you for. They see that it
/// didn't happen, never why. 404 if it isn't waiting for your answer.
/// </summary>
public sealed class DeclineSwapEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<SwapIdRequest, SantaSwapsResponse>
{
    public override void Configure()
    {
        Post("/api/secret-santa/swaps/{id}/decline");
        Description(route => route.Accepts<SwapIdRequest>());
    }

    public override async Task HandleAsync(SwapIdRequest request, CancellationToken ct)
    {
        var mySlug = SignedInFriend.SlugOf(User);
        var declined = await db.SantaSwapRequests
            .Where(swap => swap.Id == request.Id && swap.Recipient.Slug == mySlug && swap.Status == SantaSwapStatus.Pending)
            .ExecuteUpdateAsync(swap => swap.SetProperty(s => s.Status, SantaSwapStatus.Declined), ct);
        if (declined == 0)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await live.SecretSantaChangedAsync(CancellationToken.None);
        await Send.OkAsync(await SantaSwapReader.ReadAsync(db, mySlug, ct), ct);
    }
}
