using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Announcements;

/// <summary>The news feed: pinned posts first, then newest first.</summary>
public sealed class GetAnnouncementsEndpoint(PartyDbContext db) : EndpointWithoutRequest<List<AnnouncementResponse>>
{
    public override void Configure()
    {
        Get("/api/announcements");
        // No AllowAnonymous(): only signed-in friends get this, plus the TV in Party Mode (a display session).
        Options(route => route.WithMetadata(new ShownOnPartyScreen()));
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var feed = await db.Announcements
            .OrderByDescending(announcement => announcement.IsPinned)
            .ThenByDescending(announcement => announcement.PostedAt)
            .Select(announcement => new AnnouncementResponse(
                announcement.Id,
                announcement.PostedAt,
                announcement.Tag,
                announcement.IsPinned,
                announcement.Title,
                announcement.Body,
                announcement.Author.Slug))
            .ToListAsync(ct);

        await Send.OkAsync(feed, ct);
    }
}
