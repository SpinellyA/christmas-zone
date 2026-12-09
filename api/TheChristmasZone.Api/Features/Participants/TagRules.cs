using System.Text.RegularExpressions;

namespace TheChristmasZone.Api.Features.Participants;

/// <summary>
/// What a gamer tag may look like, and how it's tidied before it's saved or looked up.
/// <list type="bullet">
/// <item>Spaces at the ends are dropped, and runs of spaces inside become one ("  Mika   Elf " is "Mika Elf").</item>
/// <item>2 to 20 characters: letters (any language), digits, spaces, and <c>_ - .</c></item>
/// <item>At least one letter or digit, so "..." isn't a tag.</item>
/// <item>Unique ignoring case: "Mika" and "MIKA" are the same tag (compared by <see cref="KeyOf"/>).</item>
/// </list>
/// </summary>
public static partial class TagRules
{
    public const int MinLength = 2;
    public const int MaxLength = 20;

    public const string WrongShape =
        "A tag is 2 to 20 characters: letters, digits, spaces, and _ - . (with at least one letter or digit).";

    public const string Taken = "That tag is already taken. Pick another one.";

    /// <summary>The tag as it will be saved: trimmed, with single spaces inside. Null stays empty.</summary>
    public static string Normalize(string? tag) => ExtraSpaces().Replace((tag ?? "").Trim(), " ");

    /// <summary>True when the (already normalized) tag follows the rules above.</summary>
    public static bool IsValid(string normalizedTag) =>
        normalizedTag.Length is >= MinLength and <= MaxLength
        && normalizedTag.All(character => char.IsLetterOrDigit(character) || character is ' ' or '_' or '-' or '.')
        && normalizedTag.Any(char.IsLetterOrDigit);

    /// <summary>What uniqueness and sign-in compare: the normalized tag in lower case.</summary>
    public static string KeyOf(string? tag) => Normalize(tag).ToLowerInvariant();

    [GeneratedRegex(@"\s+")]
    private static partial Regex ExtraSpaces();
}
