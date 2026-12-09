namespace TheChristmasZone.Api.Features.Leaderboard;

/// <summary>1st = 5 points, 2nd = 3, 3rd = 1. Anything else earns nothing.</summary>
public static class ScoringRule
{
    public static int PointsFor(int place) => place switch
    {
        1 => 5,
        2 => 3,
        3 => 1,
        _ => 0
    };
}
