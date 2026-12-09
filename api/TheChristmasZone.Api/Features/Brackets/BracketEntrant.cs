using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Brackets;

/// <summary>Someone in a tournament's bracket, with their seed (drawn at random once, when the Host set the entrants).</summary>
[PrimaryKey(nameof(EventId), nameof(Seed))]
[Index(nameof(EventId), nameof(ParticipantId), IsUnique = true)]
public class BracketEntrant
{
    public int EventId { get; set; }
    public PartyEvent Event { get; set; } = null!;

    /// <summary>1 = top seed.</summary>
    public int Seed { get; set; }

    public int ParticipantId { get; set; }
    public Participant Participant { get; set; } = null!;
}
