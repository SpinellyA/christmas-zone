using TheChristmasZone.Api.Shared.Time;

namespace TheChristmasZone.Api.Features.Party;

/// <summary>
/// The one place the party date lives on the server (the frontend's twin is
/// web/src/lib/features/party/partyNight.ts). Every seeded time on the night is built from it.
/// </summary>
public static class PartyNight
{
    public static readonly DateOnly PartyDate = new(2026, 12, 26);

    /// <summary>
    /// A time on the party night, in Manila time. Hours before noon roll over to the next
    /// morning, so <c>At(1, 0)</c> means 1:00 AM after the party, not before it.
    /// </summary>
    public static DateTimeOffset At(int hour, int minute)
    {
        var day = hour < 12 ? PartyDate.AddDays(1) : PartyDate;
        return ManilaTime.At(day.Year, day.Month, day.Day, hour, minute);
    }
}
