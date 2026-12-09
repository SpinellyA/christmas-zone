namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>
/// The neighbourhood names the public site shows next to a blurred light ("around Banilad"). The nearest one to the
/// <b>blurred</b> point is used, never to the exact pin.
///
/// Source: general knowledge of Metro Cebu. The middle points are approximate (a few hundred metres either way), which
/// is fine: the point they're compared with is already moved 250 to 450 m on purpose. Neighbourhood names are public.
/// </summary>
public static class CebuAreas
{
    public static readonly IReadOnlyList<CebuArea> All =
    [
        // Cebu City, uptown
        new("Lahug", new(10.3300, 123.8980)),
        new("Banilad", new(10.3430, 123.9120)),
        new("IT Park / Apas", new(10.3300, 123.9060)),
        new("Capitol Site", new(10.3160, 123.8910)),
        new("Guadalupe", new(10.3220, 123.8800)),
        new("Mabolo", new(10.3150, 123.9150)),
        new("Kasambagan", new(10.3300, 123.9180)),
        new("Talamban", new(10.3670, 123.9150)),
        new("Busay", new(10.3600, 123.8800)),
        new("Fuente / Kamputhaw", new(10.3100, 123.8930)),
        new("Cebu Business Park", new(10.3180, 123.9050)),
        new("Sambag", new(10.3050, 123.8890)),
        new("Kalunasan", new(10.3300, 123.8730)),
        new("Banawa", new(10.3100, 123.8750)),
        new("Pit-os", new(10.3950, 123.9200)),
        new("Bacayan", new(10.3770, 123.9250)),

        // Cebu City, downtown and south
        new("Downtown / Colon", new(10.2960, 123.9000)),
        new("Carbon", new(10.2930, 123.8980)),
        new("Pasil", new(10.2880, 123.8930)),
        new("Labangon", new(10.3000, 123.8800)),
        new("Tisa", new(10.3000, 123.8650)),
        new("Punta Princesa", new(10.2930, 123.8750)),
        new("Basak", new(10.2880, 123.8700)),
        new("Mambaling", new(10.2850, 123.8800)),
        new("Quiot", new(10.2900, 123.8600)),
        new("Pardo", new(10.2800, 123.8600)),
        new("Inayawan", new(10.2650, 123.8550)),
        new("Bulacao", new(10.2700, 123.8480)),
        new("SRP", new(10.2700, 123.8750)),

        // Talisay
        new("Tabunok", new(10.2620, 123.8400)),
        new("Talisay", new(10.2450, 123.8350)),

        // Mandaue, Consolacion and Liloan
        new("Mandaue City Centre", new(10.3330, 123.9350)),
        new("Subangdaku", new(10.3220, 123.9250)),
        new("Banilad (Mandaue)", new(10.3450, 123.9270)),
        new("Cabancalan", new(10.3550, 123.9300)),
        new("Consolacion", new(10.3760, 123.9570)),
        new("Liloan", new(10.4000, 123.9900)),

        // Mactan
        new("Lapu-Lapu / Pusok", new(10.3220, 123.9650)),
        new("Mactan Airport", new(10.3070, 123.9790)),
        new("Maribago", new(10.2900, 124.0000)),
        new("Marigondon", new(10.2760, 123.9850)),
        new("Punta Engaño", new(10.3200, 124.0300)),
        new("Cordova", new(10.2550, 123.9550))
    ];

    /// <summary>The area whose middle is closest to this point.</summary>
    public static CebuArea NearestTo(GeoPoint point) => All.MinBy(area => area.Centre.DistanceMetersTo(point))!;
}
