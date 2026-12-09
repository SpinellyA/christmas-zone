using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Participants;

/// <summary>
/// Makes the URL-safe slug for a new participant from their tag: "Mika the Elf" becomes "mika-the-elf", "Ñiño" becomes
/// "nino". If that slug is taken, a number goes on the end ("mika-2", "mika-3", ...).
///
/// A slug is made once, when the invite is created, and kept when the tag is renamed later: it's in links people
/// have shared, in session tokens and in every Secret Santa, potluck and song record that points at them.
/// </summary>
public static partial class ParticipantSlugs
{
    /// <summary>Used if a tag has no letters or digits that fit in a URL (e.g. only Japanese characters).</summary>
    public const string Fallback = "guest";

    private const int MaxBaseLength = 30;

    /// <summary>The slug a tag would get if nobody had it yet.</summary>
    public static string BaseFor(string tag)
    {
        // "Ñ" is "N" plus a combining mark: split them apart, then drop the marks.
        var withoutAccents = new string(tag.Normalize(NormalizationForm.FormD)
            .Where(character => CharUnicodeInfo.GetUnicodeCategory(character) != UnicodeCategory.NonSpacingMark)
            .ToArray());

        var slug = NotLettersOrDigits().Replace(withoutAccents.ToLowerInvariant(), "-").Trim('-');
        if (slug.Length > MaxBaseLength)
        {
            slug = slug[..MaxBaseLength].TrimEnd('-');
        }

        return slug.Length == 0 ? Fallback : slug;
    }

    /// <summary>A slug for this tag that nobody on the guest list has yet.</summary>
    public static async Task<string> UniqueForAsync(PartyDbContext db, string tag, CancellationToken ct)
    {
        var baseSlug = BaseFor(tag);
        var taken = await db.Participants
            .Where(person => person.Slug == baseSlug || person.Slug.StartsWith(baseSlug + "-"))
            .Select(person => person.Slug)
            .ToListAsync(ct);

        return FirstFree(baseSlug, taken.ToHashSet());
    }

    /// <summary>The base slug if it's free, otherwise base-2, base-3, ...</summary>
    public static string FirstFree(string baseSlug, IReadOnlySet<string> taken)
    {
        if (!taken.Contains(baseSlug))
        {
            return baseSlug;
        }

        var number = 2;
        while (taken.Contains($"{baseSlug}-{number}"))
        {
            number++;
        }

        return $"{baseSlug}-{number}";
    }

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NotLettersOrDigits();
}
