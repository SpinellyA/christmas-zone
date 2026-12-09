using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>GET /api/secret-santa/match</c> (signed in): who you're buying for, read from your session token.
/// 404 until the names are drawn. There's no way to ask about anyone else's match.
/// </summary>
public sealed class GetMyMatchEndpoint(PartyDbContext db) : EndpointWithoutRequest<MatchResponse>
{
    public override void Configure()
    {
        Get("/api/secret-santa/match");
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var receiverSlug = await MatchFinder.ReceiverSlugForAsync(db, SignedInFriend.SlugOf(User), ct);
        if (receiverSlug is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await Send.OkAsync(new MatchResponse(receiverSlug), ct);
    }
}
