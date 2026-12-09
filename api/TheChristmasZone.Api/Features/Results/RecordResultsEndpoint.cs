using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Results;

/// <summary>
/// <c>PUT /api/admin/events/{slug}/results</c> (Host): records a Podium event's podium, or replaces the one already there.
/// The leaderboard is worked out from results on every read, so it changes straight away. Answers the event as saved.
/// </summary>
public sealed class RecordResultsEndpoint(PartyDbContext db, TimeProvider clock, PartyBroadcaster live)
    : Endpoint<RecordResultsRequest, EventResponse>
{
    public override void Configure()
    {
        Put("/api/admin/events/{slug}/results");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(RecordResultsRequest request, CancellationToken ct)
    {
        var slug = request.Slug.ToLowerInvariant();
        var partyEvent = await db.PartyEvents
            .Include(existing => existing.Teams).ThenInclude(team => team.Members).ThenInclude(member => member.Participant)
            .FirstOrDefaultAsync(existing => existing.Slug == slug, ct);
        if (partyEvent is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        if (partyEvent.Scoring == EventScoring.Tournament)
        {
            ThrowError(ResultRules.FromTheBracket, StatusCodes.Status409Conflict);
        }

        // Only people who have joined can be on a podium.
        var participantsBySlug = await db.Participants
            .Where(person => person.Status == ParticipantStatus.Joined)
            .ToDictionaryAsync(person => person.Slug, ct);
        foreach (var problem in ResultRules.ProblemsWith(
                     EventShape.Of(partyEvent), request.Placements, participantsBySlug.Keys.ToHashSet()))
        {
            AddError(problem);
        }

        ThrowIfAnyErrors();

        await PodiumWriter.ReplaceAsync(
            db,
            partyEvent,
            request.Placements.Select(placement => (
                placement.Place,
                (IReadOnlyList<Participant>)placement.ParticipantSlugs.Select(member => participantsBySlug[member]).ToList(),
                placement.TeamName)),
            clock.GetUtcNow(),
            ct);
        await db.SaveChangesAsync(ct);
        // It's saved, so tell the open pages even if this caller has already hung up (hence no ct).
        await live.ResultRecordedAsync(partyEvent.Slug, CancellationToken.None);

        await Send.OkAsync((await EventReader.ReadOneAsync(db, partyEvent.Slug, withPartyState: true, ct))!, ct);
    }
}
