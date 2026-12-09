namespace TheChristmasZone.Api.Features.Location;

/// <summary>
/// Ported from web/src/lib/features/location/venueSeed.ts. The venue name and area are real;
/// arrival, parking and commute details are still placeholders.
/// </summary>
public static class VenueSeed
{
    public static Venue Create() => new()
    {
        Name = "The TCZ House",
        Address = "Plaza Housing, Busay, Cebu City",
        HostContact = "Message the Host in the group chat",
        Arrival = "Look for the house with the fairy lights. Ring the bell; don't knock, the dog will answer.",
        Parking = "A few slots in front of the house (first come). Placeholder: confirm with the host.",
        RideHailing = "Set the drop-off pin to Plaza Housing, Busay and tell the guard you're at the TCZ party.",
        Commute = "Placeholder: the host will post the best route up to Busay in the group chat.",
        GoingHome = "Group ride-share calls at 12:30 AM and whenever we wrap up (3 AM at the latest). Nobody heads home alone.",
        NeedARide = "Post in the group chat; the Host will match drivers."
    };
}
