namespace TheChristmasZone.Api.Features.Potluck;

/// <summary>The potluck table's categories, in menu order. "Ice" became "Ice &amp; Utilities" (ice, plates, cups, charcoal...).</summary>
public static class PotluckCategories
{
    public const string IceAndUtilities = "Ice & Utilities";

    public static readonly IReadOnlyList<string> All = ["Mains", "Sides", "Desserts", "Drinks", IceAndUtilities];

    public static readonly string PickOne = $"Pick a category: {string.Join(", ", All)}.";

    /// <summary>Where a category sits in the menu (unknown ones last).</summary>
    public static int OrderOf(string category)
    {
        var index = All.ToList().IndexOf(category);
        return index < 0 ? All.Count : index;
    }
}
