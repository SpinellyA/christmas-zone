using TheChristmasZone.Api.Features.FriendLocations;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>The Metro Cebu pin box, the coarse land outline, and the distance maths they rely on.</summary>
public sealed class MetroCebuMapTests
{
    [Theory]
    [InlineData(10.3300, 123.8980)] // Lahug
    [InlineData(10.2960, 123.9000)] // Colon
    [InlineData(10.3070, 123.9790)] // Mactan airport
    [InlineData(10.2700, 123.8750)] // SRP
    [InlineData(10.4000, 123.9900)] // Liloan
    public void Places_on_land_are_on_land(double lat, double lng)
    {
        Assert.True(MetroCebuLand.Contains(new GeoPoint(lat, lng)));
    }

    [Theory]
    [InlineData(10.3000, 123.9300)] // the Mactan channel, between the port and Mactan
    [InlineData(10.2200, 123.9000)] // out in the strait, south of Mactan
    [InlineData(10.4200, 124.0400)] // off Liloan
    [InlineData(10.2600, 123.8850)] // off the SRP
    [InlineData(10.3300, 124.0480)] // off Punta Engaño
    public void Places_at_sea_are_not_land(double lat, double lng)
    {
        Assert.False(MetroCebuLand.Contains(new GeoPoint(lat, lng)));
    }

    [Theory]
    [InlineData(10.20, 123.80, true)] // the corners count
    [InlineData(10.45, 124.05, true)]
    [InlineData(10.3431, 123.9127, true)]
    [InlineData(10.1999, 123.9, false)]
    [InlineData(10.4501, 123.9, false)]
    [InlineData(10.3, 123.7999, false)]
    [InlineData(10.3, 124.0501, false)]
    [InlineData(14.5995, 120.9842, false)] // Manila
    [InlineData(0, 0, false)]
    public void Pins_must_be_inside_the_Metro_Cebu_box(double lat, double lng, bool inside)
    {
        Assert.Equal(inside, MetroCebuBounds.Contains(lat, lng));
    }

    [Fact]
    public void Moving_a_point_goes_the_distance_asked()
    {
        var start = new GeoPoint(10.33, 123.90);

        foreach (var bearing in new[] { 0.0, 45, 90, 135, 180, 225, 270, 315 })
        {
            Assert.InRange(start.Moved(400, bearing).DistanceMetersTo(start), 399.5, 400.5);
        }
    }

    [Fact]
    public void North_is_up_and_east_is_right()
    {
        var start = new GeoPoint(10.33, 123.90);

        Assert.True(start.Moved(300, 0).Lat > start.Lat);
        Assert.True(start.Moved(300, 90).Lng > start.Lng);
        Assert.True(start.Moved(300, 180).Lat < start.Lat);
        Assert.True(start.Moved(300, 270).Lng < start.Lng);
    }
}
