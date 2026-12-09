namespace TheChristmasZone.Api.Features.Announcements;

/// <summary>Matches the frontend's <c>Announcement</c> type (web/src/lib/features/announcements/announcement.ts).</summary>
public sealed record AnnouncementResponse(
    Guid Id,
    DateTimeOffset PostedAt,
    AnnouncementTag Tag,
    bool IsPinned,
    string Title,
    string Body,
    string AuthorSlug);
