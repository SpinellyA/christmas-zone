using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// Just enough for the invite page ("Hello, Mika. You're invited..."): their tag, photo and whether they've already
/// joined (so the page can say "welcome back" instead). Nothing private.
/// </summary>
public sealed record InvitePageResponse(string Tag, string? PhotoUrl, ParticipantStatus Status);
