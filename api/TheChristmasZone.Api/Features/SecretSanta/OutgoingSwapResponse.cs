namespace TheChristmasZone.Api.Features.SecretSanta;

/// <param name="WasDeclined">Turned down. Never says why, even when the swap couldn't have worked.</param>
public sealed record OutgoingSwapResponse(Guid Id, string RecipientSlug, bool WasDeclined);
