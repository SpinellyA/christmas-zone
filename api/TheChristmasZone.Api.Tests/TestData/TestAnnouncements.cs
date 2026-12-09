using System.Globalization;
using TheChristmasZone.Api.Features.Announcements;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.Party;
using TheChristmasZone.Api.Shared.Time;

namespace TheChristmasZone.Api.Tests.TestData;

/// <summary>Six test posts (the old mock seed): one pinned "Save the date" by Andi, the newest is "Breaking".</summary>
public static class TestAnnouncements
{
    public static List<Announcement> Create(IReadOnlyDictionary<string, Participant> participantsBySlug)
    {
        Announcement Post(DateTimeOffset postedAt, AnnouncementTag tag, bool isPinned, string title, string body, string authorSlug) => new()
        {
            Id = Guid.NewGuid(),
            PostedAt = postedAt,
            Tag = tag,
            IsPinned = isPinned,
            Title = title,
            Body = body,
            Author = participantsBySlug[authorSlug]
        };

        var partyDate = PartyNight.PartyDate.ToString("MMM d", CultureInfo.InvariantCulture);

        return
        [
            Post(ManilaTime.At(2026, 11, 25, 10, 0), AnnouncementTag.Info, isPinned: true,
                $"Save the date: {partyDate}",
                "TheChristmasZone 2026 is on! 7 PM at the TCZ House. Clear your schedule.",
                "andi"),
            Post(ManilaTime.At(2026, 12, 1, 20, 0), AnnouncementTag.Santa, isPinned: false,
                "Names are drawn",
                "Your Secret Santa match is waiting in the Santa tab. Keep it secret!",
                "mika"),
            Post(ManilaTime.At(2026, 12, 5, 18, 0), AnnouncementTag.Food, isPinned: false,
                "Potluck slots are open",
                "We need desserts and ice. Lots of ice.",
                "drew"),
            Post(ManilaTime.At(2026, 12, 9, 23, 59), AnnouncementTag.Santa, isPinned: false,
                "Wishlists are locked",
                "No more edits. Happy shopping.",
                "mika"),
            Post(PartyNight.At(20, 52), AnnouncementTag.Game, isPinned: false,
                "Team Icicle takes Charades",
                "Clean sweep in round 3. Leaderboard updated.",
                "sky"),
            Post(PartyNight.At(21, 50), AnnouncementTag.Breaking, isPinned: false,
                "Wrap Battle starts NOW",
                "Grab a partner and head to the living room.",
                "sam")
        ];
    }
}
