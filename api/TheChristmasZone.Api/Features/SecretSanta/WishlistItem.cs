using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>One thing on a friend's wishlist. Private: their Secret Santa sees it, and the Host sees it without a name.</summary>
public class WishlistItem
{
    public Guid Id { get; set; }
    public int ParticipantId { get; set; }
    public Participant Participant { get; set; } = null!;

    /// <summary>Where it appears in the list, starting at 1.</summary>
    public int Position { get; set; }

    public required string Title { get; set; }
    public string? Note { get; set; }

    /// <summary>Free text like "~₱300".</summary>
    public string? PriceHint { get; set; }
}
