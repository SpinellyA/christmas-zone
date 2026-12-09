namespace TheChristmasZone.Api.Features.Events;

/// <summary>What kind of block of the night an event is. Each type has sensible defaults (see <see cref="EventTypeDefaults"/>).</summary>
public enum EventType
{
    Meal,
    Game,
    Tournament,
    GiftExchange,
    Toast,
    FreeTime
}
