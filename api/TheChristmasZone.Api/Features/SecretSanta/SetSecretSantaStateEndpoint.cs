using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>PUT /api/admin/secret-santa/state</c> (Host): the manual override. Moves the draw along (Not drawn, Drawn, Revealed)
/// without changing who has whom: e.g. reveal early, or hide the ring again after the automatic reveal (it won't reveal
/// again unless the exchange moves). Showing matches needs a draw first (409 otherwise); a new draw is
/// <c>POST /api/admin/secret-santa/draw</c>. Back to Not drawn unlocks wishlists.
/// </summary>
public sealed class SetSecretSantaStateEndpoint(PartyDbContext db, TimeProvider clock, PartyBroadcaster live)
    : Endpoint<SetSecretSantaStateRequest, SecretSantaStateResponse>
{
    public override void Configure()
    {
        Put("/api/admin/secret-santa/state");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(SetSecretSantaStateRequest request, CancellationToken ct)
    {
        if (request.State != SecretSantaState.NotDrawn && !await db.SantaPairings.AnyAsync(ct))
        {
            ThrowError("Draw the names first. There are no matches to show yet.", StatusCodes.Status409Conflict);
        }

        var party = await db.PartyDetails.SingleAsync(ct);
        party.SecretSantaState = request.State;
        await db.SaveChangesAsync(ct);
        // Friends only, and only "it changed": each one then asks for their own match. Saved, so no ct.
        await live.SecretSantaChangedAsync(CancellationToken.None);

        await Send.OkAsync(await SecretSantaStateResponse.ReadAsync(db, clock, ct), ct);
    }
}
