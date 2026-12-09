namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>The body of <c>PUT /api/admin/secret-santa/state</c>.</summary>
public sealed record SetSecretSantaStateRequest(SecretSantaState State);
