using Microsoft.EntityFrameworkCore;

namespace TheChristmasZone.Api.Features.Participants;

/// <summary>
/// Someone on the guest list. The Host creates them as an invite (<see cref="ParticipantStatus.Invited"/>); they become
/// <see cref="ParticipantStatus.Joined"/> the first time they use their invite code.
/// </summary>
[Index(nameof(Slug), IsUnique = true)]
[Index(nameof(TagKey), IsUnique = true)]
[Index(nameof(InviteToken), IsUnique = true)]
public class Participant
{
    public int Id { get; set; }

    /// <summary>
    /// Their address on the site, e.g. "mika" in <c>/participants/mika</c>. Made from the tag when the invite is
    /// created (see <see cref="ParticipantSlugs"/>) and never changed after that, so links and sessions keep working
    /// when the Host renames the tag.
    /// </summary>
    public required string Slug { get; set; }

    /// <summary>Their gamer tag as typed, tidied ("Mika the Elf"). Unique, ignoring upper and lower case.</summary>
    public required string Tag { get; set; }

    /// <summary>
    /// The tag in lower case (see <see cref="TagRules.KeyOf"/>). The unique index sits on this column, so "Mika" and
    /// "MIKA" can't both exist, and signing in finds the tag whatever the casing.
    /// </summary>
    public required string TagKey { get; set; }

    public required string FullName { get; set; }

    /// <summary>
    /// Their glow colour, <c>#rrggbb</c> in lower case, always bright enough to glow on black (see <see cref="GlowColor"/>).
    /// New people get a distinct one from <see cref="GlowPalette"/>; they can change it themselves, and so can the Host.
    /// </summary>
    public required string Color { get; set; }

    /// <summary>The secret part of their personal invite link (<c>/invite/{token}</c>). Never sent in a public response.</summary>
    public required string InviteToken { get; set; }

    /// <summary>
    /// A one-way hash of their 6-digit invite code (see <c>Features/SignIn/CodeHasher.cs</c>); the code itself is never
    /// stored. Never sent in any response.
    /// </summary>
    public required string CodeHash { get; set; }

    public ParticipantStatus Status { get; set; } = ParticipantStatus.Invited;

    /// <summary>When the Host created the invite.</summary>
    public DateTimeOffset InvitedAt { get; set; }

    /// <summary>When they first used their code. Null while they're still only invited.</summary>
    public DateTimeOffset? JoinedAt { get; set; }

    /// <summary>
    /// Goes up by one whenever the Host resets their code. Every session token carries the version it was signed with,
    /// and a token with an older version is refused, so a reset signs them out everywhere.
    /// </summary>
    public int SessionVersion { get; set; }

    /// <summary>
    /// The Host runs the night and is the only one who can use the Admin routes. A hidden flag: it's never shown on
    /// the guest list.
    /// </summary>
    public bool IsHost { get; set; }

    /// <summary>Their profile photo, kept in its own table so loading a participant doesn't load the picture.</summary>
    public ParticipantPhoto? Photo { get; set; }

    /// <summary>
    /// Latitude of the exact pin the Host dropped where they live, or null if not placed. <b>Private</b>: only the Admin
    /// routes send it. Everyone else gets the blurred point (see <c>Features/FriendLocations/LocationBlur.cs</c>).
    /// </summary>
    public double? HomeLat { get; private set; }

    /// <summary>Longitude of the exact pin; null exactly when <see cref="HomeLat"/> is. Private, like it.</summary>
    public double? HomeLng { get; private set; }

    /// <summary>They live at the TCZ House: their light is the House itself, so they have no pin of their own.</summary>
    public bool LivesAtHouse { get; private set; }

    /// <summary>Places their pin (exact, private) and takes them out of the TCZ House.</summary>
    public void PlaceHomeAt(double lat, double lng)
    {
        HomeLat = lat;
        HomeLng = lng;
        LivesAtHouse = false;
    }

    /// <summary>They live at the TCZ House, so any pin of their own is removed.</summary>
    public void MoveIntoHouse()
    {
        HomeLat = null;
        HomeLng = null;
        LivesAtHouse = true;
    }

    /// <summary>Not placed at all: no pin, not at the House.</summary>
    public void ClearHome()
    {
        HomeLat = null;
        HomeLng = null;
        LivesAtHouse = false;
    }

    /// <summary>
    /// Marks them as joined, the first time their code works. Returns true only that first time, so the caller knows
    /// to tell everyone the guest list changed.
    /// </summary>
    public bool MarkJoined(DateTimeOffset now)
    {
        if (Status == ParticipantStatus.Joined)
        {
            return false;
        }

        Status = ParticipantStatus.Joined;
        JoinedAt = now;
        return true;
    }
}
