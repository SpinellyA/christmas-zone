using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.FriendLocations;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Tab;

/// <summary>
/// <c>PUT /api/admin/tab/lock</c> (Host): locks or unlocks the tab (see <see cref="TabLock"/>). Answers the whole tab.
/// </summary>
public sealed class SetTabLockEndpoint(PartyDbContext db, LocationBlur blur, PartyBroadcaster live) : Endpoint<SetTabLockRequest, TabResponse>
{
    public override void Configure()
    {
        Put("/api/admin/tab/lock");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(SetTabLockRequest request, CancellationToken ct)
    {
        var party = await db.PartyDetails.SingleAsync(ct);
        party.TabLocked = request.Locked;
        await db.SaveChangesAsync(ct);
        // Saved, so tell the friends' open pages even if the Host hangs up (hence no ct).
        await live.TabChangedAsync(CancellationToken.None);

        await Send.OkAsync((await TabReader.ReadAsync(db, ct)).ToResponse(blur), ct);
    }
}
