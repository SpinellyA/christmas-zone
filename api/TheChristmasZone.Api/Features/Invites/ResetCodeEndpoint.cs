using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// <c>POST /api/admin/invites/{slug}/code</c> (Host): gives someone a new random 6-digit code. The old code stops
/// working at once, any lockout on their tag is lifted, and every session they already had ends (their old token gets
/// 401, their live updates disconnect). The plain code is in this one answer only (see <see cref="NewCodeResponse"/>).
/// The Host resetting their own code signs themselves out too.
/// </summary>
public sealed class ResetCodeEndpoint(PartyDbContext db, CodeHasher codes, SignInLockout lockout, SessionEnder sessions)
    : Endpoint<InviteSlugRequest, NewCodeResponse>
{
    public override void Configure()
    {
        Post("/api/admin/invites/{slug}/code");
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

        var code = InviteSecrets.NewCode();
        participant.CodeHash = codes.Hash(code);
        participant.SessionVersion++; // tokens signed before this one are refused from now on
        await db.SaveChangesAsync(ct);
        lockout.Unlock(SignInLockout.KeyFor(participant.TagKey));
        sessions.EndSessionsOf(participant.Slug);

        await Send.OkAsync(new NewCodeResponse(participant.Slug, code), ct);
    }
}
