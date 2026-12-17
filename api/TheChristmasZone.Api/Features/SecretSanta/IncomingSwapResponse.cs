namespace TheChristmasZone.Api.Features.SecretSanta;

/// <param name="CanAccept">False when the swap would break the draw. Only the person asked sees this, never the sender.</param>
public sealed record IncomingSwapResponse(Guid Id, string SenderSlug, bool CanAccept);
