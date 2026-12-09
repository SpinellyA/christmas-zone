using TheChristmasZone.Api.Features.Leaderboard;

namespace TheChristmasZone.Api.Tests.Unit;

public sealed class ScoringRuleTests
{
    [Theory]
    [InlineData(1, 5)]
    [InlineData(2, 3)]
    [InlineData(3, 1)]
    [InlineData(4, 0)]
    [InlineData(0, 0)]
    public void Each_place_earns_five_three_one_or_nothing(int place, int expectedPoints)
    {
        Assert.Equal(expectedPoints, ScoringRule.PointsFor(place));
    }
}
