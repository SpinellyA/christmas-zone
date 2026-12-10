namespace TheChristmasZone.Api.Features.Location;

/// <summary>Where the party is. There is exactly one row.</summary>
public class Venue
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Address { get; set; }
    public required string HostContact { get; set; }

    /// <summary>
    /// A map link to the house itself, set by the Host in Admin. Null until then. Only signed-in friends see it, and it's
    /// not in the seed, because the repository is public and this is somebody's home.
    /// </summary>
    public string? HouseMapUrl { get; set; }
}