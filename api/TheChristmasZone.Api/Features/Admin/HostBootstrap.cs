using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Invites;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.SignIn;

namespace TheChristmasZone.Api.Features.Admin;

/// <summary>
/// The guest list starts empty, and only the Host can send invites, so somebody has to be the first Host.
/// On startup, if nobody is the Host yet, this creates them from <see cref="HostSettings"/>, already Joined.
///
/// <list type="bullet">
/// <item>A Host already exists: nothing happens (the settings are ignored, so changing them later changes nothing).</item>
/// <item>Settings missing: a warning in the log, and the API starts anyway (it just has no Host).</item>
/// <item>Settings present but wrong (bad tag, a code that isn't 6 digits, a tag someone else has): the API refuses to
/// start, with a message saying which setting to fix. The code itself is never logged.</item>
/// </list>
/// </summary>
public static class HostBootstrap
{
    public const string MissingSettingsWarning =
        "No Host yet, and the Host settings are missing, so nobody can open Admin or send invites. "
        + "Set Host:Tag, Host:FullName and Host:Code (6 digits), e.g. as Host__Tag, Host__FullName and Host__Code "
        + "environment variables, and restart (see api/README.md).";

    /// <returns>True if a Host was created.</returns>
    public static async Task<bool> EnsureHostAsync(
        PartyDbContext db,
        CodeHasher codes,
        HostSettings settings,
        TimeProvider clock,
        ILogger logger,
        CancellationToken ct)
    {
        if (await db.Participants.AnyAsync(person => person.IsHost, ct))
        {
            return false;
        }

        if (!settings.IsComplete)
        {
            logger.LogWarning(MissingSettingsWarning);
            return false;
        }

        var tag = TagRules.Normalize(settings.Tag);
        if (!TagRules.IsValid(tag))
        {
            throw new InvalidOperationException($"'Host:Tag' isn't a valid tag. {TagRules.WrongShape}");
        }

        if (!CodeHasher.IsWellFormed(settings.Code))
        {
            throw new InvalidOperationException("'Host:Code' must be exactly six digits.");
        }

        var tagKey = TagRules.KeyOf(tag);
        if (await db.Participants.AnyAsync(person => person.TagKey == tagKey, ct))
        {
            throw new InvalidOperationException(
                "'Host:Tag' belongs to someone already on the guest list. Pick another tag for the Host.");
        }

        var now = clock.GetUtcNow();
        var slug = await ParticipantSlugs.UniqueForAsync(db, tag, ct);
        db.Participants.Add(new Participant
        {
            Slug = slug,
            Tag = tag,
            TagKey = tagKey,
            FullName = settings.FullName!.Trim(),
            Color = await DefaultGlowColor.ForAsync(db, slug, ct),
            InviteToken = InviteSecrets.NewLinkToken(),
            CodeHash = codes.Hash(settings.Code!),
            IsHost = true,
            Status = ParticipantStatus.Joined,
            InvitedAt = now,
            JoinedAt = now
        });
        await db.SaveChangesAsync(ct);

        logger.LogInformation("Created the Host from the Host settings. They can sign in with their tag and code.");
        return true;
    }
}
