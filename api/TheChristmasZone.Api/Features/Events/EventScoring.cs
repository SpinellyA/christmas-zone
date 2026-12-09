namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// How an event scores: not at all, a podium the Host records (5/3/1 points), or a single-elimination bracket the Host
/// advances, whose final writes the podium.
/// </summary>
public enum EventScoring
{
    None,
    Podium,
    Tournament
}
