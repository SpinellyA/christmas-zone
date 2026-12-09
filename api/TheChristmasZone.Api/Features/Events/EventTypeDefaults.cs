namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// What an event gets when the Host leaves a field out of the form: each type has a sensible format, scoring and length,
/// so the admin form can stay short (a Toast is 15 minutes for everyone, a Tournament is a 1-on-1 bracket for an hour).
/// </summary>
public static class EventTypeDefaults
{
    public static EventFormat FormatFor(EventType type) => type switch
    {
        EventType.Game or EventType.Tournament => EventFormat.Solo,
        _ => EventFormat.Everyone
    };

    public static EventScoring ScoringFor(EventType type) => type switch
    {
        EventType.Game => EventScoring.Podium,
        EventType.Tournament => EventScoring.Tournament,
        _ => EventScoring.None
    };

    public static int DurationMinutesFor(EventType type) => type switch
    {
        EventType.Meal => 60,
        EventType.Game => 30,
        EventType.Tournament => 60,
        EventType.GiftExchange => 45,
        EventType.Toast => 15,
        _ => 30
    };
}
