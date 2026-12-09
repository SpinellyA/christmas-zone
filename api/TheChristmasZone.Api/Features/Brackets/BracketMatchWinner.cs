using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Brackets;

/// <summary>
/// Who won one bracket match, as the Host recorded it. Players, byes and later rounds aren't stored: they're worked out
/// from the seeds and these winners (see <see cref="SingleEliminationBracket"/>).
/// </summary>
[PrimaryKey(nameof(EventId), nameof(MatchId))]
public class BracketMatchWinner
{
    public int EventId { get; set; }
    public PartyEvent Event { get; set; } = null!;

    /// <summary>"r1m2" = round 1, match 2.</summary>
    [MaxLength(12)]
    public required string MatchId { get; set; }

    public int WinnerId { get; set; }
    public Participant Winner { get; set; } = null!;
}
