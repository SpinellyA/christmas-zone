using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Activities;

/// <summary>
/// <c>POST /api/activity-ideas</c> (signed in): adds an idea to the pool. It starts with the heart of whoever suggested
/// it. Answers 201 with the new idea.
/// </summary>
public sealed class SuggestActivityEndpoint(PartyDbContext db, TimeProvider clock, PartyBroadcaster live)
    : Endpoint<SuggestActivityRequest, ActivityIdeaResponse>
{
    public override void Configure()
    {
        Post("/api/activity-ideas");
    }

    public override async Task HandleAsync(SuggestActivityRequest request, CancellationToken ct)
    {
        var mySlug = SignedInFriend.SlugOf(User);
        var me = await db.Participants.FirstAsync(person => person.Slug == mySlug, ct);

        var idea = new ActivityIdea
        {
            Title = request.Title.Trim(),
            Kind = request.Kind,
            Details = request.Details?.Trim() ?? "",
            SuggestedBy = me,
            IsAnonymous = request.IsAnonymous,
            SuggestedAt = clock.GetUtcNow(),
            Votes = [new ActivityIdeaVote { Participant = me }]
        };
        db.ActivityIdeas.Add(idea);
        await db.SaveChangesAsync(ct);
        // It's saved, so tell the other friends' open pages even if this caller has already hung up (hence no ct).
        await live.ActivityIdeasChangedAsync(CancellationToken.None);

        await Send.ResponseAsync(
            (await ActivityPool.FindAsync(db, idea.Id, mySlug, ct))!, StatusCodes.Status201Created, ct);
    }
}
