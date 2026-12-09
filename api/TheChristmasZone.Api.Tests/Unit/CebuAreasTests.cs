using TheChristmasZone.Api.Features.FriendLocations;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>The neighbourhood table, and finding the nearest one to a point.</summary>
public sealed class CebuAreasTests
{
    [Fact]
    public void The_table_has_30_to_50_differently_named_areas()
    {
        Assert.InRange(CebuAreas.All.Count, 30, 50);
        Assert.Equal(CebuAreas.All.Count, CebuAreas.All.Select(area => area.Name).Distinct().Count());
    }

    [Fact]
    public void Every_area_middle_is_on_land_inside_Metro_Cebu()
    {
        Assert.All(CebuAreas.All, area =>
        {
            Assert.True(MetroCebuBounds.Contains(area.Centre.Lat, area.Centre.Lng), area.Name);
            Assert.True(MetroCebuLand.Contains(area.Centre), area.Name);
        });
    }

    [Fact]
    public void Every_area_is_its_own_nearest()
    {
        Assert.All(CebuAreas.All, area => Assert.Equal(area.Name, CebuAreas.NearestTo(area.Centre).Name));
    }

    [Theory]
    [InlineData(10.3445, 123.9105, "Banilad")]
    [InlineData(10.3292, 123.9049, "IT Park / Apas")]
    [InlineData(10.3125, 123.9160, "Mabolo")]
    [InlineData(10.3085, 123.9770, "Mactan Airport")]
    [InlineData(10.2690, 123.8760, "SRP")]
    [InlineData(10.3700, 123.9160, "Talamban")]
    public void A_point_gets_the_area_it_is_closest_to(double lat, double lng, string expected)
    {
        Assert.Equal(expected, CebuAreas.NearestTo(new GeoPoint(lat, lng)).Name);
    }
}
