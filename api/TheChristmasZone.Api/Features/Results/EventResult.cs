using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Events;

namespace TheChristmasZone.Api.Features.Results;

/// <summary>
/// The podium of one finished event: recorded by the Host (Podium scoring) or written by the bracket when a
/// tournament's final is decided. An event has at most one. The leaderboard scores every podium place 5/3/1.
/// </summary>
[Index(nameof(EventId), IsUnique = true)]
public class EventResult
{
    public int Id { get; set; }
    public int EventId { get; set; }
    public PartyEvent Event { get; set; } = null!;

    /// <summary>When it was recorded (server clock). The newest one is the leaderboard's "Last updated".</summary>
    public DateTimeOffset RecordedAt { get; set; }

    public List<PodiumPlace> Placements { get; set; } = [];
}
