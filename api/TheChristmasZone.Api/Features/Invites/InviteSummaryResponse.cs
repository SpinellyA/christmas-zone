using System.Linq.Expressions;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// One invite as the Host sees it in Admin: the public profile, plus when they were invited, whether they're the Host,
/// and their personal link's path so it can be copied again. Never the code (only its hash is stored).
/// </summary>
public sealed record InviteSummaryResponse(
    string Slug,
    string Tag,
    string FullName,
    string? PhotoUrl,
    ParticipantStatus Status,
    DateTimeOffset InvitedAt,
    DateTimeOffset? JoinedAt,
    bool IsHost,
    string LinkPath,
    string Color)
{
    /// <summary>Builds the summary inside the database query, so the photo's bytes are never read.</summary>
    public static readonly Expression<Func<Participant, InviteSummaryResponse>> FromParticipant = participant =>
        new InviteSummaryResponse(
            participant.Slug,
            participant.Tag,
            participant.FullName,
            participant.Photo == null ? null : PhotoUrls.PathStart + participant.Slug + PhotoUrls.VersionPart + participant.Photo.Hash,
            participant.Status,
            participant.InvitedAt,
            participant.JoinedAt,
            participant.IsHost,
            InviteLinks.PathStart + participant.InviteToken,
            participant.Color);
}
