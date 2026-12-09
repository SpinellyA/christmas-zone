using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Awards;

/// <summary>A superlative ("Most Festive Sweater") and, once decided, who won it. Sealed until the ceremony.</summary>
public class Award
{
    public int Id { get; set; }

    /// <summary>Where it appears in the list, starting at 1.</summary>
    public int Position { get; set; }

    public required string Name { get; set; }

    /// <summary>Why they won ("Strutted the runway like it was Paris."). Null until a winner is decided.</summary>
    public string? Description { get; set; }

    /// <summary>Null until a winner is decided.</summary>
    public int? WinnerId { get; set; }
    public Participant? Winner { get; set; }
}
