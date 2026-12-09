namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>A point on the map, in degrees (WGS 84, the same numbers a map pin gives).</summary>
public readonly record struct GeoPoint(double Lat, double Lng)
{
    /// <summary>The Earth's mean radius. Plenty accurate for a few hundred metres around Cebu.</summary>
    public const double EarthRadiusMeters = 6_371_000;

    private const double MetersPerDegree = EarthRadiusMeters * Math.PI / 180;

    /// <summary>Straight-line distance over the Earth's surface (haversine), in metres.</summary>
    public double DistanceMetersTo(GeoPoint other)
    {
        var lat1 = ToRadians(Lat);
        var lat2 = ToRadians(other.Lat);
        var halfDLat = (lat2 - lat1) / 2;
        var halfDLng = ToRadians(other.Lng - Lng) / 2;

        var a = Math.Sin(halfDLat) * Math.Sin(halfDLat)
                + Math.Cos(lat1) * Math.Cos(lat2) * Math.Sin(halfDLng) * Math.Sin(halfDLng);
        return 2 * EarthRadiusMeters * Math.Asin(Math.Min(1, Math.Sqrt(a)));
    }

    /// <summary>
    /// The point <paramref name="meters"/> away in the direction <paramref name="bearingDegrees"/> (0 = north, 90 = east).
    /// A flat-map step, which is exact enough over half a kilometre.
    /// </summary>
    public GeoPoint Moved(double meters, double bearingDegrees)
    {
        var bearing = ToRadians(bearingDegrees);
        var northMeters = meters * Math.Cos(bearing);
        var eastMeters = meters * Math.Sin(bearing);

        return new GeoPoint(
            Lat + northMeters / MetersPerDegree,
            Lng + eastMeters / (MetersPerDegree * Math.Cos(ToRadians(Lat))));
    }

    /// <summary>Both numbers rounded to this many decimal places (4 decimals is about 11 m).</summary>
    public GeoPoint Rounded(int decimals) =>
        new(Math.Round(Lat, decimals, MidpointRounding.AwayFromZero), Math.Round(Lng, decimals, MidpointRounding.AwayFromZero));

    private static double ToRadians(double degrees) => degrees * Math.PI / 180;
}
