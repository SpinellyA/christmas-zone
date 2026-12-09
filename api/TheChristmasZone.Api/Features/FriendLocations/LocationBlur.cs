using System.Buffers.Binary;
using System.Security.Cryptography;
using System.Text;

namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>
/// Turns the exact pin the Host dropped into the point the public site shows: moved a fixed distance (250 to 450 m) in a
/// fixed direction that only the server can work out, then rounded to 4 decimals.
///
/// <list type="bullet">
/// <item><b>Fixed per person.</b> The distance and direction come from HMAC-SHA256(<see cref="LocationSettings.BlurSecret"/>,
/// slug), so the same person always lands in the same blurred spot. Asking again and again can't average the blur away,
/// the way a fresh random offset on every request could.</item>
/// <item><b>Secret.</b> Without the secret, the offset can't be undone from the slug and the blurred point.</item>
/// <item><b>On land.</b> A point in the sea would give the blur away (the real home is obviously near the coast), so if
/// the offset lands in the sea (<see cref="MetroCebuLand"/>), the next of 8 evenly spaced directions is tried. If all 8
/// are at sea, the nearest neighbourhood middle at least 250 m from the pin is used instead.</item>
/// </list>
/// </summary>
public sealed class LocationBlur(LocationSettings settings)
{
    /// <summary>The promised range. The offset is picked a little inside it, so rounding can't push it out.</summary>
    public const double MinDistanceMeters = 250;
    public const double MaxDistanceMeters = 450;

    /// <summary>Rounding to 4 decimals moves a point by under 8 m, so 10 m of margin on each end is plenty.</summary>
    private const double RoundingMarginMeters = 10;

    public const int DirectionsToTry = 8;
    public const int Decimals = 4;

    private readonly byte[] _key = Encoding.UTF8.GetBytes(settings.BlurSecret);

    /// <summary>
    /// What the public sees for someone: null when they aren't placed or live at the TCZ House (the House is their light),
    /// otherwise the blurred point and the neighbourhood nearest to it.
    /// </summary>
    public PublicLocationResponse? PublicLocationOf(string slug, double? homeLat, double? homeLng, bool livesAtHouse)
    {
        if (livesAtHouse || homeLat is not { } lat || homeLng is not { } lng)
        {
            return null;
        }

        var blurred = Blur(slug, new GeoPoint(lat, lng));
        return new PublicLocationResponse(blurred.Lat, blurred.Lng, CebuAreas.NearestTo(blurred).Name);
    }

    /// <summary>The blurred point for this person's exact pin. Always the same for the same slug, pin and secret.</summary>
    public GeoPoint Blur(string slug, GeoPoint exact)
    {
        var hash = HMACSHA256.HashData(_key, Encoding.UTF8.GetBytes(slug));
        var shortest = MinDistanceMeters + RoundingMarginMeters;
        var longest = MaxDistanceMeters - RoundingMarginMeters;
        var distance = shortest + FractionAt(hash, 0) * (longest - shortest);
        var firstBearing = FractionAt(hash, 4) * 360;

        for (var turn = 0; turn < DirectionsToTry; turn++)
        {
            var bearing = firstBearing + turn * (360.0 / DirectionsToTry);
            var candidate = exact.Moved(distance, bearing).Rounded(Decimals);
            if (MetroCebuLand.Contains(candidate))
            {
                return candidate;
            }
        }

        return NearestNeighbourhoodAwayFrom(exact);
    }

    /// <summary>The last resort for a pin with sea all round it: a neighbourhood's middle, never closer than 250 m.</summary>
    private static GeoPoint NearestNeighbourhoodAwayFrom(GeoPoint exact) =>
        CebuAreas.All
            .Select(area => area.Centre)
            .Where(centre => centre.DistanceMetersTo(exact) >= MinDistanceMeters)
            .MinBy(centre => centre.DistanceMetersTo(exact))
            .Rounded(Decimals);

    /// <summary>Four bytes of the hash as a number from 0 up to (not including) 1.</summary>
    private static double FractionAt(byte[] hash, int offset) =>
        BinaryPrimitives.ReadUInt32BigEndian(hash.AsSpan(offset, 4)) / 4_294_967_296.0;
}
