namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// Events are stored as "minutes after the party starts" and sent as real times. Moving the party's start moves every
/// event with it, and the Host never has to retype the program.
/// </summary>
public static class EventTimes
{
    /// <summary>The longest an event can run: half a day.</summary>
    public const int MaxDurationMinutes = 720;

    /// <summary>When an event starts, as a real (UTC) time.</summary>
    public static DateTimeOffset StartOf(DateTimeOffset partyStartsAt, int startOffsetMinutes) =>
        partyStartsAt.AddMinutes(startOffsetMinutes).ToUniversalTime();

    /// <summary>When an event ends, as a real (UTC) time.</summary>
    public static DateTimeOffset EndOf(DateTimeOffset partyStartsAt, int startOffsetMinutes, int durationMinutes) =>
        StartOf(partyStartsAt, startOffsetMinutes + durationMinutes);

    /// <summary>
    /// How many whole minutes after the party's start this time is, rounded to the nearest minute (seconds the form sent
    /// are dropped). Negative when it's before the party.
    /// </summary>
    public static int OffsetOf(DateTimeOffset partyStartsAt, DateTimeOffset startsAt) =>
        (int)Math.Round((startsAt - partyStartsAt).TotalMinutes, MidpointRounding.AwayFromZero);

    /// <summary>The party's length in whole minutes.</summary>
    public static int PartyLengthMinutes(DateTimeOffset partyStartsAt, DateTimeOffset partyEndsAt) =>
        (int)Math.Floor((partyEndsAt - partyStartsAt).TotalMinutes);

    /// <summary>
    /// An event must start inside the party: from the very start, and before the end (it may run past the end; the night
    /// is "we'll see" anyway).
    /// </summary>
    public static bool StartsWithinParty(int startOffsetMinutes, int partyLengthMinutes) =>
        startOffsetMinutes >= 0 && startOffsetMinutes < partyLengthMinutes;
}
