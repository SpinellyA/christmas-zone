namespace TheChristmasZone.Api.Features.Info;

/// <summary>One block on the Info page, like "Dress code" or "House rules".</summary>
public class InfoSection
{
    public int Id { get; set; }

    /// <summary>Where it appears on the page, starting at 1.</summary>
    public int Position { get; set; }

    public required string Title { get; set; }

    /// <summary>Which drawn icon the frontend shows: "shirt", "shopping-bag", "house" or "sparkles".</summary>
    public required string Icon { get; set; }

    public string? Headline { get; set; }
    public List<string> Points { get; set; } = [];
}
