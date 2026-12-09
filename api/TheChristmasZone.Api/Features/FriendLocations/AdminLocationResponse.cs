using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>
/// One person on the Host's location map in Admin: the <b>exact</b> pin (Host only, never anywhere else) next to the
/// blurred <see cref="Location"/> the public sees, so the Host can check what friends of friends will see.
/// </summary>
/// <param name="ExactLat">The pin the Host dropped, or null if not placed.</param>
/// <param name="ExactLng">The pin the Host dropped, or null if not placed.</param>
/// <param name="Location">The public, blurred spot, exactly as the guest list shows it (null when not placed or at the House).</param>
public sealed record AdminLocationResponse(
    string Slug,
    string Tag,
    string FullName,
    string? PhotoUrl,
    string Color,
    ParticipantStatus Status,
    bool LivesAtHouse,
    double? ExactLat,
    double? ExactLng,
    PublicLocationResponse? Location)
{
    public static AdminLocationResponse From(ParticipantRow row, LocationBlur blur) => new(
        row.Slug,
        row.Tag,
        row.FullName,
        row.PhotoUrl,
        row.Color,
        row.Status,
        row.LivesAtHouse,
        row.HomeLat,
        row.HomeLng,
        row.ToResponse(blur).Location);
}
