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
/// <c>PUT /api/admin/events/{slug}/bracket/matches/{matchId}</c> (Host): records a match's winner, who moves on to the
/// next round. Changing a winner, or undoing a match (<c>winnerSlug: null</c>), clears every later match on that path.
/// When the final is decided, the podium is written to the event's results (champion 1st, finalist 2nd, both semi-final
/// losers share 3rd), so the leaderboard scores it 5/3/1; undoing the final takes that podium away again.
/// </summary>
public sealed class RecordMatchWinnerEndpoint(PartyDbContext db, TimeProvider clock, PartyBroadcaster live)
    : Endpoint<RecordMatchWinnerRequest, EventResponse>
{
    public const string NoEntrants = "Set the bracket's entrants first.";

    public override void Configure()
    {
        Put("/api/admin/events/{slug}/bracket/matches/{matchId}");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(RecordMatchWinnerRequest request, CancellationToken ct)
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

        var stored = (await BracketStore.ReadAsync(db, [partyEvent.Id], ct)).GetValueOrDefault(partyEvent.Id);
        if (stored.Seeded is null)
        {
            ThrowError(NoEntrants, StatusCodes.Status409Conflict);
        }

        var matchId = request.MatchId.ToLowerInvariant();
        var winnerSlug = request.WinnerSlug?.Trim().ToLowerInvariant();
        var before = SingleEliminationBracket.Build(stored.Seeded, stored.Winners);
        switch (SingleEliminationBracket.ProblemWithWinner(before, matchId, winnerSlug))
        {
            case SingleEliminationBracket.NoSuchMatch:
                await Send.NotFoundAsync(ct);
                return;
            case SingleEliminationBracket.WinnerNotInMatch:
                ThrowError(SingleEliminationBracket.WinnerNotInMatch);
                break;
            case { } problem:
                ThrowError(problem, StatusCodes.Status409Conflict);
                break;
        }

        var winners = SingleEliminationBracket.WithWinner(stored.Seeded, stored.Winners, matchId, winnerSlug);
        var after = SingleEliminationBracket.Build(stored.Seeded, winners);
        var podium = SingleEliminationBracket.PodiumOf(after);
        var participantsBySlug = await db.Participants
            .Where(person => stored.Seeded.Contains(person.Slug))
            .ToDictionaryAsync(person => person.Slug, ct);

        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.BracketMatchWinners.Where(winner => winner.EventId == partyEvent.Id).ExecuteDeleteAsync(ct);
        db.BracketMatchWinners.AddRange(winners.Select(winner => new BracketMatchWinner
        {
            EventId = partyEvent.Id,
            MatchId = winner.Key,
            Winner = participantsBySlug[winner.Value]
        }));

        var podiumChanged = podium is not null || await PodiumWriter.RemoveAsync(db, partyEvent.Id, ct);
        if (podium is not null)
        {
            await PodiumWriter.ReplaceAsync(db, partyEvent, PlacesOf(podium, participantsBySlug), clock.GetUtcNow(), ct);
        }

        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);

        // Saved, so tell the open pages even if the Host hangs up (hence no ct).
        await live.ProgramChangedAsync(partyEvent.Slug, CancellationToken.None);
        if (podiumChanged)
        {
            await live.ResultRecordedAsync(partyEvent.Slug, CancellationToken.None);
        }

        await Send.OkAsync((await EventReader.ReadOneAsync(db, partyEvent.Slug, withPartyState: true, ct))!, ct);
    }

    private static IEnumerable<(int Place, IReadOnlyList<Participant> Members, string? TeamName)> PlacesOf(
        BracketPodium podium,
        IReadOnlyDictionary<string, Participant> participantsBySlug)
    {
        yield return (1, [participantsBySlug[podium.ChampionSlug]], null);
        yield return (2, [participantsBySlug[podium.RunnerUpSlug]], null);
        if (podium.SharedThirdSlugs.Count > 0)
        {
            yield return (3, podium.SharedThirdSlugs.Select(slug => participantsBySlug[slug]).ToList(), null);
        }
    }
}
