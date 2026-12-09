namespace TheChristmasZone.Api.Features.LiveUpdates;

/// <summary>Which potluck seat changed. Clients read the table again.</summary>
public sealed record PotluckChangedMessage(Guid SlotId);
