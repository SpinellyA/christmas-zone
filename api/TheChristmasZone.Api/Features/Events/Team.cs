namespace TheChristmasZone.Api.Features.Events;

/// <summary>A team inside one Teams-format event, like "Team Icicle".</summary>
public class Team
{
    public int Id { get; set; }
    public int EventId { get; set; }
    public PartyEvent Event { get; set; } = null!;

    /// <summary>Where it appears in the event's team list, starting at 1.</summary>
    public int Position { get; set; }

    public required string Name { get; set; }
    public List<TeamMember> Members { get; set; } = [];
}
