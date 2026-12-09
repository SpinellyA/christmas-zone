using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>Links a friend to a team. Each friend appears at most once per team.</summary>
[PrimaryKey(nameof(TeamId), nameof(ParticipantId))]
public class TeamMember
{
    public int TeamId { get; set; }
    public Team Team { get; set; } = null!;
    public int ParticipantId { get; set; }
    public Participant Participant { get; set; } = null!;

    /// <summary>Keeps the members in the order they were listed.</summary>
    public int Position { get; set; }
}
