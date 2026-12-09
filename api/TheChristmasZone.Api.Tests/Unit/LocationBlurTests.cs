using Microsoft.Extensions.Configuration;
using TheChristmasZone.Api.Features.FriendLocations;
using TheChristmasZone.Api.Tests.TestData;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>
/// The public site shows a friend's home moved 250 to 450 m in a secret, fixed direction, rounded to 4 decimals, always
/// on land, with the neighbourhood nearest to the moved point.
/// </summary>
public sealed class LocationBlurTests
{
    private readonly LocationBlur _blur = TestLocations.Blur;

    /// <summary>Inland pins and pins right by the sea (SRP, Mactan, Liloan, Cordova, the piers).</summary>
    public static TheoryData<double, double> Pins => new()
    {
        { 10.343127, 123.912749 }, // Banilad
        { 10.330412, 123.906183 }, // IT Park
        { 10.360000, 123.880000 }, // Busay
        { 10.272318, 123.877964 }, // SRP, by the sea
        { 10.322000, 123.962000 }, // Pusok, by the channel
        { 10.399000, 123.998000 }, // Liloan, by the sea
        { 10.252000, 123.950000 }, // Cordova, by the sea
        { 10.294000, 123.902000 }  // by the piers
    };

    private static IEnumerable<string> ManySlugs() => Enumerable.Range(1, 300).Select(number => $"friend-{number}");

    [Fact]
    public void The_same_person_always_lands_in_the_same_spot()
    {
        var first = _blur.Blur("mika", TestLocations.MikaPin);
        var again = new LocationBlur(new LocationSettings(TestLocations.BlurSecret)).Blur("mika", TestLocations.MikaPin);

        Assert.Equal(first, again);
        Assert.NotEqual(TestLocations.MikaPin, first);
    }

    [Fact]
    public void Different_people_at_the_same_pin_are_moved_differently()
    {
        var spots = ManySlugs().Select(slug => _blur.Blur(slug, TestLocations.MikaPin)).ToList();

        Assert.True(spots.Distinct().Count() > 250, "Most people should get their own direction and distance.");
    }

    [Theory]
    [MemberData(nameof(Pins))]
    public void The_blurred_spot_is_250_to_450_metres_from_the_pin(double lat, double lng)
    {
        var pin = new GeoPoint(lat, lng);

        foreach (var slug in ManySlugs())
        {
            var distance = _blur.Blur(slug, pin).DistanceMetersTo(pin);
            Assert.InRange(distance, LocationBlur.MinDistanceMeters, LocationBlur.MaxDistanceMeters);
        }
    }

    [Fact]
    public void The_distances_and_directions_are_spread_out_not_all_the_same()
    {
        var pin = TestLocations.MikaPin;
        var spots = ManySlugs().Select(slug => _blur.Blur(slug, pin)).ToList();
        var distances = spots.Select(spot => spot.DistanceMetersTo(pin)).ToList();

        Assert.True(distances.Min() < 300 && distances.Max() > 400, $"Distances {distances.Min():0}..{distances.Max():0}");
        Assert.Contains(spots, spot => spot.Lat > pin.Lat && spot.Lng > pin.Lng);
        Assert.Contains(spots, spot => spot.Lat > pin.Lat && spot.Lng < pin.Lng);
        Assert.Contains(spots, spot => spot.Lat < pin.Lat && spot.Lng > pin.Lng);
        Assert.Contains(spots, spot => spot.Lat < pin.Lat && spot.Lng < pin.Lng);
    }

    [Fact]
    public void Another_secret_moves_everyone_somewhere_else()
    {
        var otherBlur = new LocationBlur(new LocationSettings("another-secret-entirely-0123456789-abcdef"));

        var withTestSecret = ManySlugs().Select(slug => _blur.Blur(slug, TestLocations.MikaPin)).ToList();
        var withOtherSecret = ManySlugs().Select(slug => otherBlur.Blur(slug, TestLocations.MikaPin)).ToList();

        Assert.True(withTestSecret.Zip(withOtherSecret).Count(pair => pair.First != pair.Second) > 290);
    }

    [Theory]
    [MemberData(nameof(Pins))]
    public void The_blurred_spot_is_always_on_land(double lat, double lng)
    {
        var pin = new GeoPoint(lat, lng);

        Assert.All(ManySlugs(), slug => Assert.True(MetroCebuLand.Contains(_blur.Blur(slug, pin)), slug));
    }

    [Fact]
    public void A_pin_by_the_sea_still_gets_moved_seawards_never()
    {
        // The SRP's seaward edge: about half of all directions point out to sea, and none of those may be used.
        var pin = new GeoPoint(10.272318, 123.877964);

        var spots = ManySlugs().Select(slug => _blur.Blur(slug, pin)).ToList();

        Assert.All(spots, spot => Assert.True(MetroCebuLand.Contains(spot)));
        Assert.True(spots.Distinct().Count() > 200);
    }

    [Fact]
    public void A_pin_dropped_in_the_sea_still_shows_on_land_at_least_250_metres_away()
    {
        var inTheChannel = new GeoPoint(10.300, 123.930);

        var spot = _blur.Blur("mika", inTheChannel);

        Assert.True(MetroCebuLand.Contains(spot));
        Assert.True(spot.DistanceMetersTo(inTheChannel) >= LocationBlur.MinDistanceMeters);
    }

    [Theory]
    [MemberData(nameof(Pins))]
    public void The_blurred_spot_is_rounded_to_4_decimals(double lat, double lng)
    {
        foreach (var slug in ManySlugs().Take(50))
        {
            var spot = _blur.Blur(slug, new GeoPoint(lat, lng));
            Assert.Equal(Math.Round(spot.Lat, 4), spot.Lat);
            Assert.Equal(Math.Round(spot.Lng, 4), spot.Lng);
        }
    }

    [Fact]
    public void The_public_location_has_the_blurred_spot_and_the_area_nearest_to_it()
    {
        var location = _blur.PublicLocationOf("mika", TestLocations.MikaPin.Lat, TestLocations.MikaPin.Lng, livesAtHouse: false)!;
        var blurred = _blur.Blur("mika", TestLocations.MikaPin);

        Assert.Equal(new PublicLocationResponse(blurred.Lat, blurred.Lng, CebuAreas.NearestTo(blurred).Name), location);
    }

    [Fact]
    public void Someone_at_the_House_or_not_placed_has_no_public_location()
    {
        Assert.Null(_blur.PublicLocationOf("toni", TestLocations.MikaPin.Lat, TestLocations.MikaPin.Lng, livesAtHouse: true));
        Assert.Null(_blur.PublicLocationOf("toni", null, null, livesAtHouse: true));
        Assert.Null(_blur.PublicLocationOf("sam", null, null, livesAtHouse: false));
        Assert.Null(_blur.PublicLocationOf("sam", 10.3, null, livesAtHouse: false));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("too-short-for-a-secret")]
    public void The_API_refuses_to_start_without_a_long_enough_blur_secret(string? secret)
    {
        var settings = new Dictionary<string, string?>();
        if (secret is not null)
        {
            settings["Locations:BlurSecret"] = secret;
        }

        var configuration = new ConfigurationBuilder().AddInMemoryCollection(settings).Build();

        var problem = Assert.Throws<InvalidOperationException>(() => LocationSettings.From(configuration));
        Assert.Equal(LocationSettings.MissingSecretMessage, problem.Message);
    }

    [Fact]
    public void A_long_enough_secret_is_read_from_the_settings()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Locations:BlurSecret"] = TestLocations.BlurSecret })
            .Build();

        Assert.Equal(TestLocations.BlurSecret, LocationSettings.From(configuration).BlurSecret);
    }
}
