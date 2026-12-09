using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.FriendLocations;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.SignIn;

/// <summary>
/// Checks an invite code and, if it's right, starts a session. Shared by both ways in: joining through the personal
/// invite link (<c>POST /api/invites/{token}/join</c>) and signing in with tag + code (<c>POST /api/session</c>).
///
/// <list type="number">
/// <item>Locked out (too many wrong codes for this tag)? Stop, without even checking the code.</item>
/// <item>Wrong code, or nobody with that tag? Count a wrong try. Both take the same time (a decoy hash).</item>
/// <item>Right code: forget the wrong tries, mark them Joined the first time (and tell everyone the guest list
/// changed), and sign a session token.</item>
/// </list>
/// </summary>
public sealed class CodeSignIn(
    PartyDbContext db,
    CodeHasher codes,
    SignInLockout lockout,
    SessionTokenIssuer sessions,
    PartyBroadcaster live,
    TimeProvider clock,
    LocationBlur blur)
{
    /// <param name="participant">Who the tag or link belongs to, or null if nobody (still counted as a wrong try).</param>
    /// <param name="tagKey">The lower-cased tag the lockout counts by: the participant's, or the one that was typed.</param>
    /// <param name="code">The code they typed.</param>
    public async Task<CodeSignInResult> TryAsync(Participant? participant, string tagKey, string? code, CancellationToken ct)
    {
        var lockoutKey = SignInLockout.KeyFor(tagKey);
        if (lockout.LockedFor(lockoutKey) is { } wait)
        {
            return CodeSignInResult.LockedOut(wait);
        }

        // Verify even when nobody has the tag, so both kinds of mistake take the same time.
        if (!codes.Verify(participant?.CodeHash, code) || participant is null)
        {
            lockout.RecordFailure(lockoutKey);
            return CodeSignInResult.WrongCode;
        }

        lockout.RecordSuccess(lockoutKey);

        if (participant.MarkJoined(clock.GetUtcNow()))
        {
            await db.SaveChangesAsync(ct);
            // Saved, so the open guest lists should hear about it even if this caller hangs up (hence no ct).
            await live.GuestsChangedAsync(participant.Slug, CancellationToken.None);
        }

        var session = sessions.Issue(participant);
        var viewerRow = await db.Participants
            .Where(person => person.Id == participant.Id)
            .Select(ParticipantRow.FromParticipant)
            .SingleAsync(ct);
        var viewer = viewerRow.ToResponse(blur);

        return CodeSignInResult.SignedIn(new SessionResponse(session.AccessToken, session.ExpiresAt, viewer, participant.IsHost));
    }
}
