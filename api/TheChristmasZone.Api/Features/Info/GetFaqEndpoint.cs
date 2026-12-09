using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Info;

public sealed class GetFaqEndpoint(PartyDbContext db) : EndpointWithoutRequest<List<FaqItemResponse>>
{
    public override void Configure()
    {
        Get("/api/info/faq");
        // No AllowAnonymous(): only signed-in friends (a valid session token) get this.
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var faq = await db.FaqItems
            .OrderBy(item => item.Position)
            .Select(item => new FaqItemResponse(item.Question, item.Answer))
            .ToListAsync(ct);

        await Send.OkAsync(faq, ct);
    }
}
