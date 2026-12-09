namespace TheChristmasZone.Api.Features.LiveUpdates;

/// <summary>Which song request changed. Clients read the queue again.</summary>
public sealed record SongsChangedMessage(Guid SongId);
