using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Leaderboard;

/// <summary>Matches the frontend's <c>LeaderboardEntry</c> type (web/src/lib/features/leaderboard/leaderboardEntry.ts).</summary>
/// <param name="Rank">Shared on ties: 1, 2, 2, 4.</param>
/// <param name="GamesWon">Number of 1st places, including team wins.</param>
public sealed record LeaderboardEntryResponse(ParticipantResponse Participant, int Rank, int Points, int GamesWon);
