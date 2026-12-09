namespace TheChristmasZone.Api.Features.Results;

/// <summary>
/// One step of an event's podium (1st, 2nd or 3rd). Team and pair events list every member; a tournament's 3rd place
/// lists both semi-final losers, who share it.
/// </summary>
public class PodiumPlace
{
    public int Id { get; set; }
    public int EventResultId { get; set; }
    public EventResult EventResult { get; set; } = null!;

    /// <summary>1, 2 or 3.</summary>
    public int Place { get; set; }

    /// <summary>Set for team events, e.g. "Team Icicle".</summary>
    public string? TeamName { get; set; }

    public List<PodiumPlaceMember> Members { get; set; } = [];
}
