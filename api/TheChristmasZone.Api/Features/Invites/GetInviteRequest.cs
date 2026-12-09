namespace TheChristmasZone.Api.Features.Invites;

/// <summary>The <c>{token}</c> part of <c>/api/invites/{token}</c>: the secret part of someone's personal invite link.</summary>
public sealed record GetInviteRequest(string Token);
