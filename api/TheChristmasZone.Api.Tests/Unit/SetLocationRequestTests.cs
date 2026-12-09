using TheChristmasZone.Api.Features.FriendLocations;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>The location body is exactly one of three shapes; anything else is unclear (a 400).</summary>
public sealed class SetLocationRequestTests
{
    [Theory]
    [InlineData(10.3, 123.9, null, null, LocationChangeKind.Pin)]
    [InlineData(null, null, true, null, LocationChangeKind.LivesAtHouse)]
    [InlineData(null, null, null, true, LocationChangeKind.Clear)]
    [InlineData(null, null, null, null, LocationChangeKind.Unclear)]
    [InlineData(10.3, null, null, null, LocationChangeKind.Unclear)]
    [InlineData(null, 123.9, null, null, LocationChangeKind.Unclear)]
    [InlineData(null, null, false, null, LocationChangeKind.Unclear)]
    [InlineData(null, null, null, false, LocationChangeKind.Unclear)]
    [InlineData(10.3, 123.9, true, null, LocationChangeKind.Unclear)]
    [InlineData(10.3, 123.9, false, null, LocationChangeKind.Unclear)]
    [InlineData(10.3, 123.9, null, true, LocationChangeKind.Unclear)]
    [InlineData(null, null, true, true, LocationChangeKind.Unclear)]
    [InlineData(10.3, null, null, true, LocationChangeKind.Unclear)]
    public void Only_the_three_shapes_are_recognised(double? lat, double? lng, bool? livesAtHouse, bool? clear, LocationChangeKind expected)
    {
        var request = new SetLocationRequest { Lat = lat, Lng = lng, LivesAtHouse = livesAtHouse, Clear = clear };

        Assert.Equal(expected, request.Kind());
    }
}
