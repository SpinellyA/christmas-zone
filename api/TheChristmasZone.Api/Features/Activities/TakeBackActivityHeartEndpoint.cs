using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Activities;

/// <summary>
/// <c>DELETE /api/activity-ideas/{id}/vote</c> (signed in): takes back your own heart. Answers with the idea as it is now.
/// </summary>
public sealed class TakeBackActivityHeartEndpoint(PartyDbContext db, PartyBroadcaster live)
    : Endpoint<ActivityIdeaIdRequest, ActivityIdeaResponse>
{
    public override void Configure()
    {
        Delete("/api/activity-ideas/{id}/vote");
    }

    public override async Task HandleAsync(ActivityIdeaIdRequest request, CancellationToken ct)
    {
        var mySlug = SignedInFriend.SlugOf(User);
        var removed = await db.ActivityIdeaVotes
            .Where(vote => vote.ActivityIdeaId == request.Id && vote.Participant.Slug == mySlug)
            .ExecuteDeleteAsync(ct);
        if (removed > 0)
        {
            await live.ActivityIdeasChangedAsync(CancellationToken.None);
        }

        var idea = await ActivityPool.FindAsync(db, request.Id, mySlug, ct);
        if (idea is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await Send.OkAsync(idea, ct);
    }
}
