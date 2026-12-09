using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// <c>POST /api/invites/{token}/join</c> (public): "enter your invite code to join". The right code marks them Joined
/// (the first time) and signs them in, exactly like <c>POST /api/session</c> (same answer, same lockout count for
/// their tag; see <see cref="CodeSignIn"/>). An unknown link is a plain 404, like <c>GET /api/invites/{token}</c>.
/// Rate limited per IP.
/// </summary>
public sealed class JoinEndpoint(PartyDbContext db, CodeSignIn signIn) : CodeSignInEndpoint<JoinRequest>
{
    public override void Configure()
    {
        Post("/api/invites/{token}/join");
        AllowAnonymous();
        Options(route => route.RequireRateLimiting(RateLimitPolicies.SignIn));
    }

    public override async Task HandleAsync(JoinRequest request, CancellationToken ct)
    {
        var participant = await db.Participants.FirstOrDefaultAsync(person => person.InviteToken == request.Token, ct);
        if (participant is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await SendSignInResultAsync(await signIn.TryAsync(participant, participant.TagKey, request.Code, ct), ct);
    }
}
