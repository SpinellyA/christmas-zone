namespace TheChristmasZone.Api.Features.Info;

public class FaqItem
{
    public int Id { get; set; }

    /// <summary>Where it appears in the list, starting at 1.</summary>
    public int Position { get; set; }

    public required string Question { get; set; }
    public required string Answer { get; set; }
}
