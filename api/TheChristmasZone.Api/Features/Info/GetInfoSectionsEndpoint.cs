using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Info;

public sealed class GetInfoSectionsEndpoint(PartyDbContext db) : EndpointWithoutRequest<List<InfoSectionResponse>>
{
    public override void Configure()
    {
        Get("/api/info/sections");
        // No AllowAnonymous(): only signed-in friends (a valid session token) get this.
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var sections = await db.InfoSections
            .OrderBy(section => section.Position)
            .Select(section => new InfoSectionResponse(section.Title, section.Icon, section.Headline, section.Points))
            .ToListAsync(ct);

        await Send.OkAsync(sections, ct);
    }
}
