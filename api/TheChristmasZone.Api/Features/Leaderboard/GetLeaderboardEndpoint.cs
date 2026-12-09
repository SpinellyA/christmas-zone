using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.FriendLocations;
using TheChristmasZone.Api.Features.Results;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Leaderboard;

/// <summary>The leaderboard, worked out from the joined friends and every recorded podium place on each request.</summary>
public sealed class GetLeaderboardEndpoint(PartyDbContext db, LocationBlur blur) : EndpointWithoutRequest<List<LeaderboardEntryResponse>>
{
    public override void Configure()
    {
        Get("/api/leaderboard");
        // No AllowAnonymous(): only signed-in friends get this, plus the TV in Party Mode (a display session).
        Options(route => route.WithMetadata(new ShownOnPartyScreen()));
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        // Only people who have joined: an invite nobody has used yet isn't playing.
        var rows = await db.Participants
            .Where(participant => participant.Status == ParticipantStatus.Joined)
            .OrderBy(participant => participant.Id)
            .Select(ParticipantRow.FromParticipant)
            .ToListAsync(ct);

        var placements = await db.PodiumPlaces
            .Select(placement => new PodiumPlaceResponse(
                placement.Place,
                placement.Members.Select(member => member.Participant.Slug).ToList(),
                placement.TeamName))
            .ToListAsync(ct);

        var participants = rows.Select(row => row.ToResponse(blur)).ToList();
        await Send.OkAsync(LeaderboardCalculator.Calculate(participants, placements), ct);
    }
}
