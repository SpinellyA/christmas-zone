namespace TheChristmasZone.Api.Tests.TestData;

/// <summary>A test team: a name and the slugs of its members.</summary>
public sealed record TestTeam(string Name, IReadOnlyList<string> MemberSlugs)
{
    /// <summary>Frozen Charades' three teams of four.</summary>
    public static readonly TestTeam Icicle = new("Team Icicle", ["andi", "drew", "mika", "tala"]);
    public static readonly TestTeam Sleet = new("Team Sleet", ["bea", "faye", "pia", "sky"]);
    public static readonly TestTeam Slush = new("Team Slush", ["dana", "dex", "sam", "toni"]);

    public static readonly TestTeam[] CharadesTeams = [Icicle, Sleet, Slush];
}
