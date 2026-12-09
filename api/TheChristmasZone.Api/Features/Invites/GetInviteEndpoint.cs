using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// <c>GET /api/invites/{token}</c> (public): whose invite link this is, so the invite page can greet them.
/// An unknown link is a plain 404. Rate limited per IP, so links can't be guessed quickly.
/// </summary>
public sealed class GetInviteEndpoint(PartyDbContext db) : Endpoint<GetInviteRequest, InvitePageResponse>
{
    public override void Configure()
    {
        Get("/api/invites/{token}");
        AllowAnonymous();
        Options(route => route.RequireRateLimiting(RateLimitPolicies.InviteLookup));
    }

    public override async Task HandleAsync(GetInviteRequest request, CancellationToken ct)
    {
        var invite = await db.Participants
            .Where(person => person.InviteToken == request.Token)
            .Select(person => new InvitePageResponse(
                person.Tag,
                person.Photo == null ? null : PhotoUrls.PathStart + person.Slug + PhotoUrls.VersionPart + person.Photo.Hash,
                person.Status))
            .FirstOrDefaultAsync(ct);

        if (invite is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await Send.OkAsync(invite, ct);
    }
}
