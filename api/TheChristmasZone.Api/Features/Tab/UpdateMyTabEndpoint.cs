using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.FriendLocations;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Tab;

/// <summary>
/// <c>PUT /api/tab/me</c> (signed in): sets your tank and/or agrees to your number. A new tank has to be at least the
/// current fair share and at most the total (400 otherwise), and can't change while the tab is locked (409); agreeing
/// still works while locked. Agreeing stores the net you agreed to, so a later change shows as a stale agreement.
/// Answers the whole tab.
/// </summary>
public sealed class UpdateMyTabEndpoint(PartyDbContext db, LocationBlur blur, PartyBroadcaster live)
    : Endpoint<UpdateMyTabRequest, TabResponse>
{
    public override void Configure()
    {
        Put("/api/tab/me");
    }

    public override async Task HandleAsync(UpdateMyTabRequest request, CancellationToken ct)
    {
        var mySlug = SignedInFriend.SlugOf(User);
        var me = await db.Participants.FirstAsync(person => person.Slug == mySlug, ct);
        var entry = await db.TabEntries.FirstOrDefaultAsync(existing => existing.ParticipantId == me.Id, ct);
        if (entry is null)
        {
            entry = new TabEntry { Participant = me };
            db.TabEntries.Add(entry);
        }

        if (request.TankAmount != entry.TankAmount)
        {
            var before = await TabReader.ReadAsync(db, ct);
            if (before.Locked)
            {
                ThrowError(TabLock.LockedMessage, StatusCodes.Status409Conflict);
            }

            if (request.TankAmount is { } tank
                && TabCalculator.TankProblem(tank, before.Result.Total, before.Result.Members.Count) is { } problem)
            {
                ThrowError(problem);
            }
        }

        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        entry.TankAmount = request.TankAmount;
        await db.SaveChangesAsync(ct);

        // The net with the new tank, read back after saving it.
        entry.AgreedNet = request.Agreed ? (await TabReader.ReadAsync(db, ct)).LineOf(mySlug)!.Net : null;
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        // Saved, so tell the other friends' open pages even if this caller has already hung up (hence no ct).
        await live.TabChangedAsync(CancellationToken.None);

        await Send.OkAsync((await TabReader.ReadAsync(db, ct)).ToResponse(blur), ct);
    }
}
