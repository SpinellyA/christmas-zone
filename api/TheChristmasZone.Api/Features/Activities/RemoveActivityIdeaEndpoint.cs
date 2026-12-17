using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Activities;

/// <summary>
/// <c>DELETE /api/activity-ideas/{id}</c> (signed in): takes an idea out of the pool, hearts and all (204). Whoever
/// suggested it may, and so may the Host; anyone else is a 403.
/// </summary>
public sealed class RemoveActivityIdeaEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<ActivityIdeaIdRequest>
{
    public const string NotYours = "Only the Host or whoever suggested it can remove an idea.";

    public override void Configure()
    {
        Delete("/api/activity-ideas/{id}");
    }

    public override async Task HandleAsync(ActivityIdeaIdRequest request, CancellationToken ct)
    {
        var mySlug = SignedInFriend.SlugOf(User);
        var idea = await ActivityPool.FindAsync(db, request.Id, mySlug, ct);
        if (idea is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        if (!User.IsInRole(PartyRoles.Host) && !idea.IsMine)
        {
            ThrowError(NotYours, StatusCodes.Status403Forbidden);
        }

        await db.ActivityIdeas.Where(stored => stored.Id == request.Id).ExecuteDeleteAsync(ct);
        await live.ActivityIdeasChangedAsync(CancellationToken.None);

        await Send.NoContentAsync(ct);
    }
}
