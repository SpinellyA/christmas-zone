namespace TheChristmasZone.Api.Features.Location;

/// <summary>Where the party is and how to get there and home. There is exactly one row.</summary>
public class Venue
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Address { get; set; }
    public required string HostContact { get; set; }
    public required string Arrival { get; set; }
    public required string Parking { get; set; }
    public required string RideHailing { get; set; }
    public required string Commute { get; set; }
    public required string GoingHome { get; set; }
    public required string NeedARide { get; set; }
}
