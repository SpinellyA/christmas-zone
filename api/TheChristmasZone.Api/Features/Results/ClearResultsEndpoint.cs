using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Results;

/// <summary>
/// <c>DELETE /api/admin/events/{slug}/results</c> (Host): removes an event's podium (204), so its points leave the
/// leaderboard. Fine if there was none. For a tournament, undo the final in the bracket instead (409).
/// </summary>
public sealed class ClearResultsEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<EventSlugRequest>
{
    public override void Configure()
    {
        Delete("/api/admin/events/{slug}/results");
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

        if (partyEvent.Scoring == EventScoring.Tournament)
        {
            ThrowError(ResultRules.FromTheBracket, StatusCodes.Status409Conflict);
        }

        if (await PodiumWriter.RemoveAsync(db, partyEvent.Id, ct))
        {
            // Removed, so tell the open pages even if the Host hangs up (hence no ct).
            await live.ResultRecordedAsync(partyEvent.Slug, CancellationToken.None);
        }

        await Send.NoContentAsync(ct);
    }
}
