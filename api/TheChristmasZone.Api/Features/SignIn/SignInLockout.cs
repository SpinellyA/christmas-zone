namespace TheChristmasZone.Api.Features.SignIn;

/// <summary>
/// Counts wrong codes per person and locks them out after too many (see <see cref="LockoutRules"/>).
///
/// The count is kept per tag (<see cref="KeyFor"/>), so signing in with tag + code and joining through the invite
/// link share one count for the same person: switching between them doesn't give extra guesses. Tags nobody has are
/// counted the same way, so a lockout never reveals which tags are real. The counts live in memory: a restart
/// forgets them, which is fine for one small API.
/// </summary>
public sealed class SignInLockout(TimeProvider clock, LockoutRules rules)
{
    private readonly Dictionary<string, FailedAttempts> _byKey = new();
    private readonly Lock _gate = new();

    /// <summary>The lockout key for a tag key (the lower-cased tag, see <c>TagRules.KeyOf</c>).</summary>
    public static string KeyFor(string tagKey) => $"tag:{tagKey}";

    /// <summary>How long until <paramref name="key"/> can be tried again, or null if it isn't locked.</summary>
    public TimeSpan? LockedFor(string key)
    {
        lock (_gate)
        {
            var now = clock.GetUtcNow();
            if (_byKey.TryGetValue(key, out var attempts) && attempts.LockedUntil > now)
            {
                return attempts.LockedUntil.Value - now;
            }

            return null;
        }
    }

    public void RecordFailure(string key)
    {
        lock (_gate)
        {
            var now = clock.GetUtcNow();
            ForgetExpired(now);

            var count = _byKey.TryGetValue(key, out var attempts) ? attempts.Count + 1 : 1;
            var firstFailureAt = attempts?.FirstFailureAt ?? now;
            var lockedUntil = count >= rules.MaxFailedAttempts ? now + rules.LockoutDuration : (DateTimeOffset?)null;

            _byKey[key] = new FailedAttempts(count, firstFailureAt, lockedUntil);
        }
    }

    /// <summary>The right code wipes the slate clean.</summary>
    public void RecordSuccess(string key) => Unlock(key);

    /// <summary>Forgets the wrong tries for someone, e.g. when the Host gives them a fresh code.</summary>
    public void Unlock(string key)
    {
        lock (_gate)
        {
            _byKey.Remove(key);
        }
    }

    /// <summary>Drops keys whose wrong tries are old and whose lock (if any) is over, so the list stays small.</summary>
    private void ForgetExpired(DateTimeOffset now)
    {
        var expired = _byKey
            .Where(entry => entry.Value.LockedUntil is { } lockedUntil
                ? lockedUntil <= now
                : now - entry.Value.FirstFailureAt >= rules.CountingWindow)
            .Select(entry => entry.Key)
            .ToList();

        foreach (var key in expired)
        {
            _byKey.Remove(key);
        }
    }
}
