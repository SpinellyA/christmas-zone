using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Party;

/// <summary><c>PUT /api/admin/party/gift-budget</c> (Host): changes the Secret Santa budget. Everyone hears <c>PartyChanged</c>.</summary>
public sealed class SetGiftBudgetEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<SetGiftBudgetRequest, PartyDetailsResponse>
{
    public override void Configure()
    {
        Put("/api/admin/party/gift-budget");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(SetGiftBudgetRequest request, CancellationToken ct)
    {
        var party = await db.PartyDetails.SingleAsync(ct);
        party.GiftBudget = request.GiftBudget.Trim();
        await db.SaveChangesAsync(ct);
        // Saved, so tell the open pages even if the Host hangs up (hence no ct).
        await live.PartyChangedAsync(CancellationToken.None);

        await Send.OkAsync((await PartyDetailsReader.ReadAsync(db, ct))!, ct);
    }
}