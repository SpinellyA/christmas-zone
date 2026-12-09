using FastEndpoints;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Party;

/// <summary><c>GET /api/party</c> (public): the party's details, with the dates the Host set.</summary>
public sealed class GetPartyDetailsEndpoint(PartyDbContext db) : EndpointWithoutRequest<PartyDetailsResponse>
{
    public override void Configure()
    {
        Get("/api/party");
        AllowAnonymous();
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var details = await PartyDetailsReader.ReadAsync(db, ct);
        if (details is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await Send.OkAsync(details, ct);
    }
}
