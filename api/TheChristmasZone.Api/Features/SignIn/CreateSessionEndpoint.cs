using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SignIn;

/// <summary>
/// <c>POST /api/session</c>: sign back in with gamer tag + 6-digit invite code and get a session token.
///
/// An unknown tag and a wrong code get the same plain 401, so nobody can tell which part was wrong. After too many
/// wrong codes for one tag, that tag is locked for a while (429), shared with joining through the invite link
/// (see <see cref="CodeSignIn"/>). The route is also rate limited per IP.
/// </summary>
public sealed class CreateSessionEndpoint(PartyDbContext db, CodeSignIn signIn) : CodeSignInEndpoint<CreateSessionRequest>
{
    /// <summary>Longer than any real tag, so junk can't fill the lockout list.</summary>
    private const int MaxTagLength = 64;

    public override void Configure()
    {
        Post("/api/session");
        AllowAnonymous();
        Options(route => route.RequireRateLimiting(RateLimitPolicies.SignIn));
    }

    public override async Task HandleAsync(CreateSessionRequest request, CancellationToken ct)
    {
        var tagKey = TagRules.KeyOf(request.Tag);
        if (tagKey.Length is 0 or > MaxTagLength)
        {
            await Send.UnauthorizedAsync(ct);
            return;
        }

        var participant = await db.Participants.FirstOrDefaultAsync(person => person.TagKey == tagKey, ct);

        await SendSignInResultAsync(await signIn.TryAsync(participant, tagKey, request.Code, ct), ct);
    }
}
