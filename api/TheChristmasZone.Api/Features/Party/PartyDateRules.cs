namespace TheChristmasZone.Api.Features.Party;

/// <summary>The party has to end after it starts, and last at most a day.</summary>
public static class PartyDateRules
{
    public static readonly TimeSpan MaxLength = TimeSpan.FromHours(24);

    public const string EndsBeforeStart = "The party has to end after it starts.";
    public const string TooLong = "Keep the party under 24 hours.";

    /// <summary>What's wrong with these dates; null when they're fine.</summary>
    public static string? ProblemWith(DateTimeOffset startsAt, DateTimeOffset endsAt)
    {
        if (endsAt <= startsAt)
        {
            return EndsBeforeStart;
        }

        return endsAt - startsAt > MaxLength ? TooLong : null;
    }
}
