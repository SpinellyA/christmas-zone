using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Brackets;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// <c>PUT /api/admin/events/{slug}</c> (Host): replaces every field of an event (left-out fields get the type's defaults
/// again). The slug never changes. Switching scoring to None is refused (409) while the event has a result; clear it
/// first. Switching away from Tournament removes the bracket (any podium it wrote stays).
/// </summary>
public sealed class UpdateEventEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<EventRequest, EventResponse>
{
    public const string HasResults =
        "This event has a result. Clear its result first (DELETE .../results), then turn its scoring off.";

    public override void Configure()
    {
        Put("/api/admin/events/{slug}");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(EventRequest request, CancellationToken ct)
    {
        var slug = request.Slug.ToLowerInvariant();
        var partyEvent = await db.PartyEvents
            .Include(existing => existing.Teams).ThenInclude(team => team.Members)
            .FirstOrDefaultAsync(existing => existing.Slug == slug, ct);
        if (partyEvent is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var prepared = await EventEditing.PrepareAsync(db, request, ct);
        foreach (var problem in prepared.Problems)
        {
            AddError(problem);
        }

        ThrowIfAnyErrors();

        if (prepared.Form.Scoring == EventScoring.None
            && await db.EventResults.AnyAsync(result => result.EventId == partyEvent.Id, ct))
        {
            ThrowError(HasResults, StatusCodes.Status409Conflict);
        }

        var leavesTournament = partyEvent.Scoring == EventScoring.Tournament
            && prepared.Form.Scoring != EventScoring.Tournament;

        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        if (leavesTournament)
        {
            await BracketStore.RemoveAsync(db, partyEvent.Id, ct);
        }

        EventEditing.Apply(partyEvent, prepared.Form, prepared.JoinedBySlug);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        // Saved, so the open pages should hear about it even if the Host hangs up (hence no ct).
        await live.ProgramChangedAsync(partyEvent.Slug, CancellationToken.None);

        var saved = await EventReader.ReadOneAsync(db, partyEvent.Slug, withPartyState: true, ct);
        await Send.OkAsync(saved!, ct);
    }
}
