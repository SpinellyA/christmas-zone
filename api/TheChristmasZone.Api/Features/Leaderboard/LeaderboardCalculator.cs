using TheChristmasZone.Api.Features.Results;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Leaderboard;

/// <summary>
/// Turns recorded podium places into ranked points. Nothing on the leaderboard is typed in by hand.
/// A port of web/src/lib/features/leaderboard/leaderboardCalculator.ts.
/// </summary>
public static class LeaderboardCalculator
{
    public static List<LeaderboardEntryResponse> Calculate(
        IReadOnlyList<ParticipantResponse> participants,
        IEnumerable<PodiumPlaceResponse> placements)
    {
        var points = participants.ToDictionary(participant => participant.Slug, _ => 0);
        var wins = participants.ToDictionary(participant => participant.Slug, _ => 0);

        foreach (var placement in placements)
        {
            var earned = ScoringRule.PointsFor(placement.Place);

            // Team games: every member gets the full points for the team's place.
            // Slugs that aren't on the guest list are ignored.
            foreach (var slug in placement.ParticipantSlugs.Where(points.ContainsKey))
            {
                points[slug] += earned;
                if (placement.Place == 1)
                {
                    wins[slug]++;
                }
            }
        }

        // Highest points first; equal points keep the order they came in (invite order), so the list doesn't
        // shuffle around. OrderByDescending is a stable sort, so it keeps that order for ties.
        var ordered = participants.OrderByDescending(participant => points[participant.Slug]);

        var entries = new List<LeaderboardEntryResponse>(participants.Count);
        foreach (var participant in ordered)
        {
            var participantPoints = points[participant.Slug];
            var previous = entries.LastOrDefault();

            // Ties share a rank, and the next rank skips ahead (1, 2, 2, 4).
            var rank = previous is not null && previous.Points == participantPoints
                ? previous.Rank
                : entries.Count + 1;

            entries.Add(new LeaderboardEntryResponse(participant, rank, participantPoints, wins[participant.Slug]));
        }

        return entries;
    }
}
