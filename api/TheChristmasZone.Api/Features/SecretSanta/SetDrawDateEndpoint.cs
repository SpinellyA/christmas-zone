using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>PUT /api/admin/secret-santa/draw-date</c> (Host): when the server draws the names by itself (and wishlists lock).
/// It has to be no later than the party's start (400). A date in the past means "within the next half minute".
/// A new date arms the automatic draw again; it never redraws names that are already drawn.
/// Friends hear <c>SecretSantaChanged</c>, everyone <c>PartyChanged</c> (the party details show the date).
/// </summary>
public sealed class SetDrawDateEndpoint(PartyDbContext db, TimeProvider clock, PartyBroadcaster live)
    : Endpoint<SetDrawDateRequest, SecretSantaStateResponse>
{
    public const string AfterPartyStart = "The draw has to happen before the party starts.";

    public override void Configure()
    {
        Put("/api/admin/secret-santa/draw-date");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(SetDrawDateRequest request, CancellationToken ct)
    {
        if (request.DrawAt == default)
        {
            ThrowError("Pick when the names are drawn.");
        }

        var party = await db.PartyDetails.SingleAsync(ct);
        var drawAt = request.DrawAt.ToUniversalTime();
        if (drawAt > party.StartsAt)
        {
            ThrowError(AfterPartyStart);
        }

        party.SecretSantaDrawOn = drawAt;
        await db.SaveChangesAsync(ct);
        // Saved, so tell the open pages even if the Host hangs up (hence no ct).
        await live.SecretSantaChangedAsync(CancellationToken.None);
        await live.PartyChangedAsync(CancellationToken.None);

        await Send.OkAsync(await SecretSantaStateResponse.ReadAsync(db, clock, ct), ct);
    }
}
