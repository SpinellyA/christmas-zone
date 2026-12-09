using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Shared.Security;

/// <summary>
/// Checks every signed-in request (and every live-update connection) against the friend's current session version.
///
/// To keep that cheap, each friend's version is remembered in memory for <see cref="RememberFor"/>, so a busy friend
/// costs at most one tiny database read per half minute. Ending a session calls <see cref="Forget"/>, so on this
/// server the old token is refused straight away. The trade-off: if the API ever runs as more than one copy, the
/// other copies may still accept the old token until their memory expires, i.e. for up to <see cref="RememberFor"/>.
/// </summary>
public sealed class SessionVersions(PartyDbContext db, IMemoryCache cache)
{
    public static readonly TimeSpan RememberFor = TimeSpan.FromSeconds(30);

    /// <summary>True if this token is from the friend's current session (always true for the TV's display token).</summary>
    public async Task<bool> AcceptsAsync(ClaimsPrincipal user, CancellationToken ct)
    {
        var slug = user.FindFirst(PartyClaims.Slug)?.Value;
        if (slug is null)
        {
            return SessionVersionRule.Accepts(user, currentVersion: null);
        }

        return SessionVersionRule.Accepts(user, await CurrentVersionAsync(slug, ct));
    }

    /// <summary>Drops the remembered version, so the next request reads the new one from the database.</summary>
    public void Forget(string slug) => cache.Remove(CacheKey(slug));

    private Task<int?> CurrentVersionAsync(string slug, CancellationToken ct) =>
        cache.GetOrCreateAsync(CacheKey(slug), entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = RememberFor;
            return db.Participants
                .Where(person => person.Slug == slug)
                .Select(person => (int?)person.SessionVersion)
                .FirstOrDefaultAsync(ct);
        });

    private static string CacheKey(string slug) => $"session-version:{slug}";
}
