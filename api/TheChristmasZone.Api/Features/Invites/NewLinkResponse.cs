namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// The new personal link's path, <c>/invite/{token}</c>, for the Host to send. The old link is already dead.
/// </summary>
public sealed record NewLinkResponse(string Slug, string LinkPath);
