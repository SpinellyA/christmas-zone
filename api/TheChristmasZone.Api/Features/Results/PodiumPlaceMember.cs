using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Results;

/// <summary>Links a friend to a podium step they share.</summary>
[PrimaryKey(nameof(PodiumPlaceId), nameof(ParticipantId))]
public class PodiumPlaceMember
{
    public int PodiumPlaceId { get; set; }
    public PodiumPlace PodiumPlace { get; set; } = null!;
    public int ParticipantId { get; set; }
    public Participant Participant { get; set; } = null!;

    /// <summary>Keeps the members in the order they were listed.</summary>
    public int Position { get; set; }
}
