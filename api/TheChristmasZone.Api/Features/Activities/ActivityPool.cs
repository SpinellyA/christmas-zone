using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Activities;

/// <summary>Reads ideas the way the page shows them to one friend.</summary>
public static class ActivityPool
{
    /// <summary>The most hearts first, then whichever was suggested first.</summary>
    public static Task<List<ActivityIdeaResponse>> LoadAsync(PartyDbContext db, string mySlug, CancellationToken ct) =>
        db.ActivityIdeas
            .OrderByDescending(idea => idea.Votes.Count)
            .ThenBy(idea => idea.SuggestedAt)
            .Select(ActivityIdeaResponse.For(mySlug))
            .ToListAsync(ct);

    /// <summary>One idea as it is now, or null if there's no such idea.</summary>
    public static Task<ActivityIdeaResponse?> FindAsync(PartyDbContext db, Guid id, string mySlug, CancellationToken ct) =>
        db.ActivityIdeas
            .Where(idea => idea.Id == id)
            .Select(ActivityIdeaResponse.For(mySlug))
            .FirstOrDefaultAsync(ct);
}
