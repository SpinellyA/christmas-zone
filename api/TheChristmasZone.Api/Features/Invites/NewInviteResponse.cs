using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// A new invite: their public profile, their personal link's path (<c>/invite/{token}</c>), and their 6-digit code.
/// The code is in this one answer only: only its hash is stored, it's never logged, and it can't be read again.
/// Lost it? Reset it.
/// </summary>
public sealed record NewInviteResponse(ParticipantResponse Participant, string LinkPath, string Code);
