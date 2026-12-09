using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Results;

/// <summary>
/// <c>GET /api/game-results</c> (friends, TV): every recorded podium, in program order, and when the newest was recorded.
/// Kept from before events replaced games: <c>gameSlug</c> is the event's slug.
/// </summary>
public sealed class GetGameResultsEndpoint(PartyDbContext db) : EndpointWithoutRequest<GameResultsResponse>
{
    public override void Configure()
    {
        Get("/api/game-results");
        // No AllowAnonymous(): only signed-in friends get this, plus the TV in Party Mode (a display session).
        Options(route => route.WithMetadata(new ShownOnPartyScreen()));
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var results = await db.EventResults
            .OrderBy(result => result.Event.StartOffsetMinutes)
            .ThenBy(result => result.Event.SortOrder)
            .Select(result => new GameResultResponse(
                result.Event.Slug,
                result.Placements
                    .OrderBy(placement => placement.Place)
                    .Select(placement => new PodiumPlaceResponse(
                        placement.Place,
                        placement.Members
                            .OrderBy(member => member.Position)
                            .Select(member => member.Participant.Slug)
                            .ToList(),
                        placement.TeamName))
                    .ToList()))
            .ToListAsync(ct);

        var lastUpdatedAt = await db.EventResults.MaxAsync(result => (DateTimeOffset?)result.RecordedAt, ct);

        await Send.OkAsync(new GameResultsResponse(lastUpdatedAt, results), ct);
    }
}
