using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.FriendLocations;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Tab;

/// <summary>
/// <c>PUT /api/admin/tab/{slug}</c> (Host): marks a friend paid (or not). Works while locked. 404 for anyone who isn't a
/// joined friend. Answers the whole tab.
/// </summary>
public sealed class SetPaidEndpoint(PartyDbContext db, LocationBlur blur, PartyBroadcaster live) : Endpoint<SetPaidRequest, TabResponse>
{
    public override void Configure()
    {
        Put("/api/admin/tab/{slug}");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(SetPaidRequest request, CancellationToken ct)
    {
        var slug = request.Slug.ToLowerInvariant();
        var person = await db.Participants
            .FirstOrDefaultAsync(candidate => candidate.Slug == slug && candidate.Status == ParticipantStatus.Joined, ct);
        if (person is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var entry = await db.TabEntries.FirstOrDefaultAsync(existing => existing.ParticipantId == person.Id, ct);
        if (entry is null)
        {
            entry = new TabEntry { Participant = person };
            db.TabEntries.Add(entry);
        }

        entry.IsPaid = request.Paid;
        await db.SaveChangesAsync(ct);
        // Saved, so tell the friends' open pages even if the Host hangs up (hence no ct).
        await live.TabChangedAsync(CancellationToken.None);

        await Send.OkAsync((await TabReader.ReadAsync(db, ct)).ToResponse(blur), ct);
    }
}
