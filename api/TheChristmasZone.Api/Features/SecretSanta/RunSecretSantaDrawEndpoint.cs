using FastEndpoints;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>POST /api/admin/secret-santa/draw</c> (Host): "draw now", before (or instead of) the automatic draw at the draw
/// date, or a redraw to take in people who joined after the draw. See <see cref="SantaDrawing"/>; it locks wishlists.
/// The answer is only the state: not even the Host gets to see who has whom.
/// Refused (409) with fewer than three joined people, and once the circle has been revealed.
/// </summary>
public sealed class RunSecretSantaDrawEndpoint(PartyDbContext db, TimeProvider clock, PartyBroadcaster live)
    : EndpointWithoutRequest<SecretSantaStateResponse>
{
    public const string NotEnoughPeople = "The draw needs at least 3 people who have joined.";
    public const string AlreadyRevealed = "The circle is already revealed. Set it back to Drawn before drawing again.";

    public override void Configure()
    {
        Post("/api/admin/secret-santa/draw");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        switch (await SantaDrawing.DrawAsync(db, Random.Shared, ct))
        {
            case SantaDrawOutcome.AlreadyRevealed:
                ThrowError(AlreadyRevealed, StatusCodes.Status409Conflict);
                break;
            case SantaDrawOutcome.NotEnoughPeople:
                ThrowError(NotEnoughPeople, StatusCodes.Status409Conflict);
                break;
        }

        // Friends only, and never the pairs: just "it changed". Each friend then asks for their own match. Saved, so no ct.
        await live.SecretSantaChangedAsync(CancellationToken.None);

        await Send.OkAsync(await SecretSantaStateResponse.ReadAsync(db, clock, ct), ct);
    }
}
