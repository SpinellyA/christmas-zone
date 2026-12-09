using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Participants;

/// <summary>
/// <c>PUT /api/my/profile/color</c> (signed in): sets your own glow colour. Whose is read from the session token, never
/// from the request, so nobody can recolour someone else (the Host does that through the invite edit). 400 for anything
/// that isn't <c>#rrggbb</c>; a colour too dark to glow on black is brightened and saved (see <see cref="GlowColor"/>).
/// The TV's display session is refused (403), like on every personal route. Everyone hears <c>GuestsChanged</c>.
/// </summary>
public sealed class SetMyColorEndpoint(PartyDbContext db, PartyBroadcaster live)
    : Endpoint<SetMyColorRequest, MyColorResponse>
{
    public override void Configure()
    {
        Put("/api/my/profile/color");
    }

    public override async Task HandleAsync(SetMyColorRequest request, CancellationToken ct)
    {
        var normalized = GlowColor.Normalize(request.Color!);
        var mySlug = SignedInFriend.SlugOf(User);
        var me = await db.Participants.FirstAsync(person => person.Slug == mySlug, ct);

        if (me.Color != normalized.Color)
        {
            me.Color = normalized.Color;
            await db.SaveChangesAsync(ct);
            // Saved, so the open pages should hear about it even if the caller hangs up (hence no ct).
            await live.GuestsChangedAsync(me.Slug, CancellationToken.None);
        }

        await Send.OkAsync(new MyColorResponse(normalized.Color, normalized.WasBrightened), ct);
    }
}
