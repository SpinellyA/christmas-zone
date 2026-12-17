using FastEndpoints;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Activities;

/// <summary><c>GET /api/activity-ideas</c> (signed in): every idea in the pool, most hearts first.</summary>
public sealed class GetActivityPoolEndpoint(PartyDbContext db) : EndpointWithoutRequest<List<ActivityIdeaResponse>>
{
    public override void Configure()
    {
        Get("/api/activity-ideas");
    }

    public override async Task HandleAsync(CancellationToken ct) =>
        await Send.OkAsync(await ActivityPool.LoadAsync(db, ct), ct);
}
