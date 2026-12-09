using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.Results;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Brackets;

/// <summary>
/// <c>PUT /api/admin/events/{slug}/bracket/entrants</c> (Host): who's in the tournament. The server shuffles them into a
/// random seed order (stored, so the bracket never reshuffles) and fills up to a power of 2 with byes for the top seeds.
/// Setting the entrants again starts a fresh bracket: recorded winners and any podium the old final wrote are cleared.
/// Answers the event with its new bracket.
/// </summary>
public sealed class SetEntrantsEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<SetEntrantsRequest, EventResponse>
{
    public const string NotJoined = "Everyone in the bracket has to have joined the party.";

    public override void Configure()
    {
        Put("/api/admin/events/{slug}/bracket/entrants");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(SetEntrantsRequest request, CancellationToken ct)
    {
        var partyEvent = await TournamentLookup.FindAsync(db, request.Slug, ct);
        if (partyEvent is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        if (partyEvent.Scoring != EventScoring.Tournament)
        {
            ThrowError(TournamentLookup.NotATournament, StatusCodes.Status409Conflict);
        }

        var slugs = request.ParticipantSlugs.Select(slug => slug.Trim().ToLowerInvariant()).ToList();
        var joinedBySlug = await db.Participants
            .Where(person => person.Status == ParticipantStatus.Joined && slugs.Contains(person.Slug))
            .ToDictionaryAsync(person => person.Slug, ct);
        if (joinedBySlug.Count != slugs.Count)
        {
            ThrowError(NotJoined);
        }

        var seeded = SingleEliminationBracket.Seed(slugs, Random.Shared);

        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await BracketStore.RemoveAsync(db, partyEvent.Id, ct);
        var hadPodium = await PodiumWriter.RemoveAsync(db, partyEvent.Id, ct);
        db.BracketEntrants.AddRange(seeded.Select((slug, index) => new BracketEntrant
        {
            EventId = partyEvent.Id,
            Seed = index + 1,
            Participant = joinedBySlug[slug]
        }));
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);

        // Saved, so tell the open pages even if the Host hangs up (hence no ct).
        await live.ProgramChangedAsync(partyEvent.Slug, CancellationToken.None);
        if (hadPodium)
        {
            await live.ResultRecordedAsync(partyEvent.Slug, CancellationToken.None);
        }

        await Send.OkAsync((await EventReader.ReadOneAsync(db, partyEvent.Slug, withPartyState: true, ct))!, ct);
    }
}
