namespace TheChristmasZone.Api.Features.Announcements;

/// <summary>
/// The body of <c>POST /api/admin/announcements</c>. The author (the Host) comes from the session token and the
/// time from the server's clock, so neither can be made up.
/// </summary>
public sealed record PostAnnouncementRequest(AnnouncementTag Tag, string Title, string Body, bool IsPinned);
