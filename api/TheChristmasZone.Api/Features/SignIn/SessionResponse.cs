using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.SignIn;

/// <summary>
/// A successful sign-in or join. The web app keeps <paramref name="AccessToken"/> and sends it as
/// <c>Authorization: Bearer ...</c> on every call; <paramref name="Viewer"/> is who just signed in.
/// </summary>
public sealed record SessionResponse(string AccessToken, DateTimeOffset ExpiresAt, ParticipantResponse Viewer, bool IsHost);
