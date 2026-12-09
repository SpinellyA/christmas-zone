using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Announcements;

/// <summary>A post on the news feed, shown on Home, the Announcements page and the TV.</summary>
public class Announcement
{
    public Guid Id { get; set; }
    public DateTimeOffset PostedAt { get; set; }
    public AnnouncementTag Tag { get; set; }
    public bool IsPinned { get; set; }
    public required string Title { get; set; }
    public required string Body { get; set; }
    public int AuthorId { get; set; }
    public Participant Author { get; set; } = null!;
}
