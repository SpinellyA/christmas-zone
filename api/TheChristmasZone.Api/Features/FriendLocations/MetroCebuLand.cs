namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>
/// A coarse outline of the land in and around Metro Cebu, so a blurred point never lands in the sea (which would give
/// the blur away). Two shapes: the Cebu mainland coast from Naga to Danao (including the South Road Properties and the
/// North Reclamation), and Mactan island (Lapu-Lapu and Cordova). Olango and the small islands are left out.
///
/// Source: drawn by hand from general knowledge of the coastline, accurate to a couple of hundred metres at best. It only
/// needs to tell "clearly on land" from "clearly at sea"; it is not a map.
/// </summary>
public static class MetroCebuLand
{
    /// <summary>The mainland coast, going round: the hills in the west (all land), then the coast from Danao down to Naga.</summary>
    private static readonly GeoPoint[] Mainland =
    [
        new(10.150, 123.700), // south-west, inland behind Naga
        new(10.550, 123.700), // north-west, the mountains
        new(10.550, 124.045), // Danao coast
        new(10.500, 124.035),
        new(10.450, 124.025), // Compostela coast
        new(10.420, 124.015),
        new(10.400, 124.005), // Liloan
        new(10.380, 123.975),
        new(10.365, 123.962), // Consolacion coast
        new(10.345, 123.950),
        new(10.330, 123.945), // Mandaue, by the bridges
        new(10.315, 123.935), // Mandaue reclamation
        new(10.305, 123.920), // North Reclamation
        new(10.300, 123.915),
        new(10.293, 123.905), // the piers
        new(10.285, 123.895), // Pasil
        new(10.280, 123.887),
        new(10.275, 123.882), // South Road Properties, seaward edge
        new(10.260, 123.875),
        new(10.250, 123.858),
        new(10.240, 123.845), // Talisay coast
        new(10.230, 123.825),
        new(10.220, 123.800), // Minglanilla coast
        new(10.205, 123.770),
        new(10.150, 123.730)  // Naga coast
    ];

    /// <summary>Mactan island, going round from the Pusok end.</summary>
    private static readonly GeoPoint[] Mactan =
    [
        new(10.345, 123.955),
        new(10.345, 123.990),
        new(10.335, 124.035), // Punta Engaño
        new(10.320, 124.050),
        new(10.300, 124.030),
        new(10.280, 124.010), // Maribago coast
        new(10.260, 123.990),
        new(10.245, 123.965),
        new(10.240, 123.940), // Cordova
        new(10.255, 123.935),
        new(10.290, 123.945),
        new(10.320, 123.950)
    ];

    private static readonly GeoPoint[][] Shapes = [Mainland, Mactan];

    /// <summary>True if the point is inside one of the land shapes.</summary>
    public static bool Contains(GeoPoint point) => Shapes.Any(shape => IsInside(shape, point));

    /// <summary>The usual ray-casting test: count how many edges a line going east from the point crosses.</summary>
    private static bool IsInside(GeoPoint[] shape, GeoPoint point)
    {
        var inside = false;
        for (int current = 0, previous = shape.Length - 1; current < shape.Length; previous = current++)
        {
            var a = shape[current];
            var b = shape[previous];
            var crossesThisLatitude = (a.Lat > point.Lat) != (b.Lat > point.Lat);
            if (crossesThisLatitude && point.Lng < (b.Lng - a.Lng) * (point.Lat - a.Lat) / (b.Lat - a.Lat) + a.Lng)
            {
                inside = !inside;
            }
        }

        return inside;
    }
}
