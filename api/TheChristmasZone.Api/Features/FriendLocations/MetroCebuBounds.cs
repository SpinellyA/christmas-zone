using System.Globalization;

namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>
/// The box a pin has to fall in: Metro Cebu, from Talisay in the south to Liloan in the north, Busay's hills in the west
/// to the tip of Mactan in the east. A pin outside it is almost certainly a slip of the mouse.
/// </summary>
public static class MetroCebuBounds
{
    public const double MinLat = 10.20;
    public const double MaxLat = 10.45;
    public const double MinLng = 123.80;
    public const double MaxLng = 124.05;

    public static readonly string OutsideMessage = string.Create(CultureInfo.InvariantCulture,
        $"That pin is outside Metro Cebu. Drop it between latitude {MinLat:0.00} and {MaxLat:0.00}, and longitude {MinLng:0.00} and {MaxLng:0.00}.");

    /// <summary>True for a point inside the box, edges included.</summary>
    public static bool Contains(double lat, double lng) =>
        lat is >= MinLat and <= MaxLat && lng is >= MinLng and <= MaxLng;
}
