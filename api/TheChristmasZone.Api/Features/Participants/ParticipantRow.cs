using System.Linq.Expressions;
using TheChristmasZone.Api.Features.FriendLocations;

namespace TheChristmasZone.Api.Features.Participants;

/// <summary>
/// The columns a person's public card (and the Host's location list) is built from, read in one query without the photo's
/// bytes. It holds the <b>exact</b> home pin, so it never leaves the server as it is: turn it into a
/// <see cref="ParticipantResponse"/> (blurred) or, for the Host only, an admin location row.
/// </summary>
public sealed record ParticipantRow(
    string Slug,
    string Tag,
    string FullName,
    string? PhotoUrl,
    ParticipantStatus Status,
    DateTimeOffset? JoinedAt,
    string Color,
    double? HomeLat,
    double? HomeLng,
    bool LivesAtHouse)
{
    /// <summary>Reads a row inside the database query, so only these columns are read.</summary>
    public static readonly Expression<Func<Participant, ParticipantRow>> FromParticipant = participant =>
        new ParticipantRow(
            participant.Slug,
            participant.Tag,
            participant.FullName,
            participant.Photo == null ? null : PhotoUrls.PathStart + participant.Slug + PhotoUrls.VersionPart + participant.Photo.Hash,
            participant.Status,
            participant.JoinedAt,
            participant.Color,
            participant.HomeLat,
            participant.HomeLng,
            participant.LivesAtHouse);

    /// <summary>The public card, with the location blurred.</summary>
    public ParticipantResponse ToResponse(LocationBlur blur) => new(
        Slug,
        Tag,
        FullName,
        PhotoUrl,
        Status,
        JoinedAt,
        Color,
        LivesAtHouse,
        blur.PublicLocationOf(Slug, HomeLat, HomeLng, LivesAtHouse));
}
