using FastEndpoints;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>GET /api/secret-santa/state</c> (signed in): where the draw is, the draw date, and why the draw is held up (if it
/// is). Says nothing about who has whom.
/// </summary>
public sealed class GetSecretSantaStateEndpoint(PartyDbContext db, TimeProvider clock) : EndpointWithoutRequest<SecretSantaStateResponse>
{
    public override void Configure()
    {
        Get("/api/secret-santa/state");
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await SecretSantaStateResponse.ReadAsync(db, clock, ct), ct);
}
