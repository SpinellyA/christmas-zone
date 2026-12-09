namespace TheChristmasZone.Api.Tests.TestData;

/// <summary>
/// Made-up winners for the seeded award categories, by category name. "Snowball MVP" is left without one, so the
/// tests also see an award nobody has won yet.
/// </summary>
public static class TestAwardWinners
{
    public static readonly Dictionary<string, (string Description, string WinnerSlug)> ByAward = new()
    {
        ["Most Festive Sweater"] = ("Strutted the runway like it was Paris.", "bea"),
        ["Iciest Poker Face"] = ("Nobody guessed a thing in Charades.", "sky"),
        ["Warmest Heart"] = ("Made sure every single person had a plate and a seat.", "andi"),
        ["Best Gift Wrapper"] = ("Newspaper comics, folded to perfection.", "toni")
    };
}
