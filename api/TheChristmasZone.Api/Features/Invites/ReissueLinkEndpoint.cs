using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// <c>POST /api/admin/invites/{slug}/link</c> (Host): gives someone a brand-new personal invite link, e.g. when the old
/// one was posted somewhere it shouldn't be. The old link stops working at once (404).
///
/// Their code and sessions stay as they are: a link alone can't sign anyone in, it still needs the code. If the code
/// may have leaked too, reset the code (that ends their sessions).
/// </summary>
public sealed class ReissueLinkEndpoint(PartyDbContext db) : Endpoint<InviteSlugRequest, NewLinkResponse>
{
    public override void Configure()
    {
        Post("/api/admin/invites/{slug}/link");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(InviteSlugRequest request, CancellationToken ct)
    {
        var slug = request.Slug.ToLowerInvariant();
        var participant = await db.Participants.FirstOrDefaultAsync(person => person.Slug == slug, ct);
        if (participant is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        participant.InviteToken = InviteSecrets.NewLinkToken();
        await db.SaveChangesAsync(ct);

        await Send.OkAsync(new NewLinkResponse(participant.Slug, InviteLinks.PathFor(participant.InviteToken)), ct);
    }
}
