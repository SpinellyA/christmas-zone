namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// The new 6-digit code, shown to the Host once so they can pass it on. Only its hash is stored; it's never logged and
/// can't be read again. Lost it? Reset it again.
/// </summary>
public sealed record NewCodeResponse(string Slug, string Code);
