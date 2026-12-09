namespace TheChristmasZone.Api.Shared.Time;

/// <summary>
/// The party happens in Manila (UTC+8, no daylight saving). Seed data is written in Manila
/// wall-clock time, like the frontend's seeds, and stored as UTC.
/// </summary>
public static class ManilaTime
{
    public static readonly TimeSpan Offset = TimeSpan.FromHours(8);

    /// <summary>A Manila wall-clock time as a UTC instant. <c>At(2026, 12, 26, 19, 0)</c> is 11:00 UTC.</summary>
    public static DateTimeOffset At(int year, int month, int day, int hour, int minute) =>
        new DateTimeOffset(year, month, day, hour, minute, 0, Offset).ToUniversalTime();
}
