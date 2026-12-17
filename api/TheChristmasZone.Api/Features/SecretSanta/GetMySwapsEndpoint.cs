using FastEndpoints;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>GET /api/secret-santa/swaps</c> (signed in): who you can ask to swap, your own request, the ones waiting for your
/// answer, and who you last swapped with. All empty unless the names are drawn and you're in the draw.
/// </summary>
public sealed class GetMySwapsEndpoint(PartyDbContext db) : EndpointWithoutRequest<SantaSwapsResponse>
{
    public override void Configure()
    {
        Get("/api/secret-santa/swaps");
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await SantaSwapReader.ReadAsync(db, SignedInFriend.SlugOf(User), ct), ct);
}
