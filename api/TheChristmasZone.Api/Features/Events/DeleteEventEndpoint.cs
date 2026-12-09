using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// <c>DELETE /api/admin/events/{slug}</c> (Host): removes an event (204), with its teams, bracket and result, so any
/// points it gave leave the leaderboard. Everyone hears <c>ProgramChanged</c> (and <c>ResultRecorded</c> if it had a result).
/// </summary>
public sealed class DeleteEventEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<EventSlugRequest>
{
    public override void Configure()
    {
        Delete("/api/admin/events/{slug}");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(EventSlugRequest request, CancellationToken ct)
    {
        var slug = request.Slug.ToLowerInvariant();
        var partyEvent = await db.PartyEvents.FirstOrDefaultAsync(existing => existing.Slug == slug, ct);
        if (partyEvent is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var hadResult = await db.EventResults.AnyAsync(result => result.EventId == partyEvent.Id, ct);
        await db.PartyEvents.Where(existing => existing.Id == partyEvent.Id).ExecuteDeleteAsync(ct);

        // Deleted, so tell the open pages even if the Host hangs up (hence no ct).
        await live.ProgramChangedAsync(partyEvent.Slug, CancellationToken.None);
        if (hadResult)
        {
            await live.ResultRecordedAsync(partyEvent.Slug, CancellationToken.None);
        }

        await Send.NoContentAsync(ct);
    }
}
