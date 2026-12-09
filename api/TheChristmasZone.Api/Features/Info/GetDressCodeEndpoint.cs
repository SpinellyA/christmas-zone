using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Info;

/// <summary>
/// <c>GET /api/info/dress-code</c>: public. The landing page shows the dress code's headline;
/// the rest of the Info page (and the FAQ) needs sign-in.
/// </summary>
public sealed class GetDressCodeEndpoint(PartyDbContext db) : EndpointWithoutRequest<DressCodeResponse>
{
    /// <summary>The Info section the headline comes from (the frontend's <c>DRESS_CODE_SECTION</c>).</summary>
    public const string DressCodeSectionTitle = "Dress code";

    public override void Configure()
    {
        Get("/api/info/dress-code");
        AllowAnonymous();
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var headline = await db.InfoSections
            .Where(section => section.Title == DressCodeSectionTitle)
            .Select(section => section.Headline)
            .FirstOrDefaultAsync(ct);

        await Send.OkAsync(new DressCodeResponse(headline), ct);
    }
}
