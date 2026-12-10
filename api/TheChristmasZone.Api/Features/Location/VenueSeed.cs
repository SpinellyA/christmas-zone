namespace TheChristmasZone.Api.Features.Location;

/// <summary>The venue, as a new database starts. The Host adds the house's map link in Admin.</summary>
public static class VenueSeed
{
    public static Venue Create() => new()
    {
        Name = "The TCZ House",
        Address = "Plaza Housing, Busay, Cebu City",
        HostContact = "Message the Host in the group chat"
    };
}