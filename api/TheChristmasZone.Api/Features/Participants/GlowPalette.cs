namespace TheChristmasZone.Api.Features.Participants;

/// <summary>
/// The sixteen curated glow colours new people get by default, in hue order. Each is vivid and bright enough to glow
/// on the black sky (all well over 3:1 against black). Sodium amber is left out on purpose: on the page it still means
/// the TCZ House, "live" and the winner. Keep it in step with the web app's <c>glowPalette.ts</c>.
/// </summary>
public static class GlowPalette
{
    public static readonly IReadOnlyList<string> Colors =
    [
        "#ff4d5e", // lantern red
        "#ff8a70", // coral
        "#ff7a33", // ember orange
        "#ffd23f", // marigold
        "#c8f53b", // lime
        "#4be36b", // green
        "#2de3b5", // mint
        "#33d6f0", // cyan
        "#4c9bff", // blue
        "#6f72ff", // indigo
        "#a066ff", // violet
        "#b7a6ff", // lavender
        "#d65cff", // orchid
        "#ff52c8", // magenta
        "#ff5c8f", // pink
        "#ff9ebf"  // blush
    ];

    /// <summary>
    /// The order new people get colours in: every fifth colour (5 and 16 share no factor, so it visits all sixteen),
    /// so people invited one after another get colours far apart on the wheel.
    /// </summary>
    public static readonly IReadOnlyList<string> AssignmentOrder =
        [.. Enumerable.Range(0, Colors.Count).Select(step => Colors[step * 5 % Colors.Count])];

    /// <summary>
    /// The colour a new person gets: the first palette colour nobody has yet (in <see cref="AssignmentOrder"/>).
    /// Once every colour is taken, one of the least-used ones, picked by the slug so it's always the same answer.
    /// Custom colours people chose themselves don't count against any palette colour.
    /// </summary>
    public static string DefaultFor(string slug, IEnumerable<string> colorsInUse)
    {
        var uses = Colors.ToDictionary(color => color, _ => 0);
        foreach (var color in colorsInUse)
        {
            var key = color.ToLowerInvariant();
            if (uses.TryGetValue(key, out var count))
            {
                uses[key] = count + 1;
            }
        }

        var fewest = uses.Values.Min();
        var candidates = AssignmentOrder.Where(color => uses[color] == fewest).ToList();
        return fewest == 0 ? candidates[0] : candidates[(int)(SlugHash(slug) % (uint)candidates.Count)];
    }

    /// <summary>
    /// FNV-1a (32-bit) over the slug's lower-case UTF-16 code units: a small, stable number for picking by slug. The web
    /// app's mock mode works out the same number.
    /// </summary>
    public static uint SlugHash(string slug)
    {
        var hash = 0x811c9dc5u;
        foreach (var unit in slug.ToLowerInvariant())
        {
            hash ^= unit;
            hash *= 0x01000193u;
        }

        return hash;
    }
}
