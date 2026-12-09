using TheChristmasZone.Api.Features.FriendLocations;

namespace TheChristmasZone.Api.Features.Participants;

/// <summary>
/// The public face of someone on the guest list: only what the guest list shows. Never their invite link, code,
/// session version, whether they're the Host, or their exact home pin.
/// </summary>
/// <param name="PhotoUrl">Where their photo is (see <see cref="PhotoUrls"/>), or null if they don't have one.</param>
/// <param name="JoinedAt">When they first used their code; null while <see cref="Status"/> is Invited.</param>
/// <param name="Color">Their glow colour, <c>#rrggbb</c> (see <see cref="GlowColor"/>).</param>
/// <param name="LivesAtHouse">They live at the TCZ House: their light is the House.</param>
/// <param name="Location">
/// Their <b>blurred</b> spot and neighbourhood (see <see cref="LocationBlur"/>). Null when the Host hasn't placed them, or
/// when they live at the House.
/// </param>
public sealed record ParticipantResponse(
    string Slug,
    string Tag,
    string FullName,
    string? PhotoUrl,
    ParticipantStatus Status,
    DateTimeOffset? JoinedAt,
    string Color,
    bool LivesAtHouse,
    PublicLocationResponse? Location)
{
    /// <summary>The public card for a participant row that's already loaded (with its photo, if any).</summary>
    public static ParticipantResponse From(Participant participant, LocationBlur blur) => new(
        participant.Slug,
        participant.Tag,
        participant.FullName,
        participant.Photo is null ? null : PhotoUrls.For(participant.Slug, participant.Photo.Hash),
        participant.Status,
        participant.JoinedAt,
        participant.Color,
        participant.LivesAtHouse,
        blur.PublicLocationOf(participant.Slug, participant.HomeLat, participant.HomeLng, participant.LivesAtHouse));
}
