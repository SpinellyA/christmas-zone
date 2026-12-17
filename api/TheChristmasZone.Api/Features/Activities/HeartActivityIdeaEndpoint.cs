using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Activities;

/// <summary>
/// <c>PUT /api/activity-ideas/{id}/vote</c> (signed in): hearts an idea as you. Doing it twice still counts once.
/// Answers with the idea as it is now.
/// </summary>
public sealed class HeartActivityIdeaEndpoint(PartyDbContext db, PartyBroadcaster live)
    : Endpoint<ActivityIdeaIdRequest, ActivityIdeaResponse>
{
    public override void Configure()
    {
        Put("/api/activity-ideas/{id}/vote");
    }

    public override async Task HandleAsync(ActivityIdeaIdRequest request, CancellationToken ct)
    {
        var idea = await ActivityPool.FindAsync(db, request.Id, ct);
        if (idea is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var mySlug = SignedInFriend.SlugOf(User);
        if (!idea.VoterSlugs.Contains(mySlug))
        {
            var myId = await db.Participants.Where(person => person.Slug == mySlug).Select(person => person.Id).FirstAsync(ct);
            db.ActivityIdeaVotes.Add(new ActivityIdeaVote { ActivityIdeaId = idea.Id, ParticipantId = myId });
            await db.SaveChangesAsync(ct);
            await live.ActivityIdeasChangedAsync(CancellationToken.None);
        }

        await Send.OkAsync((await ActivityPool.FindAsync(db, request.Id, ct))!, ct);
    }
}
