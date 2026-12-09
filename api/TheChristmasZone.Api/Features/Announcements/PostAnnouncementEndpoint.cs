using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Announcements;

/// <summary>
/// <c>POST /api/admin/announcements</c> (Host): posts news to the feed and the TV. Answers 201 with the post,
/// and sends the same post to every open page (the TV included).
/// </summary>
public sealed class PostAnnouncementEndpoint(PartyDbContext db, TimeProvider clock, PartyBroadcaster live)
    : Endpoint<PostAnnouncementRequest, AnnouncementResponse>
{
    public override void Configure()
    {
        Post("/api/admin/announcements");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(PostAnnouncementRequest request, CancellationToken ct)
    {
        var authorSlug = SignedInFriend.SlugOf(User);
        var author = await db.Participants.FirstAsync(person => person.Slug == authorSlug, ct);

        var announcement = new Announcement
        {
            Id = Guid.NewGuid(),
            PostedAt = clock.GetUtcNow(),
            Tag = request.Tag,
            IsPinned = request.IsPinned,
            Title = request.Title.Trim(),
            Body = request.Body.Trim(),
            Author = author
        };
        db.Announcements.Add(announcement);
        await db.SaveChangesAsync(ct);

        var posted = new AnnouncementResponse(
            announcement.Id,
            announcement.PostedAt,
            announcement.Tag,
            announcement.IsPinned,
            announcement.Title,
            announcement.Body,
            author.Slug);
        // It's saved, so tell the open pages even if this caller has already hung up (hence no ct).
        await live.AnnouncementPostedAsync(posted, CancellationToken.None);

        await Send.ResponseAsync(posted, StatusCodes.Status201Created, ct);
    }
}
