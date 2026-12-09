using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>An event form read against the party: the tidied form, what's wrong with it, and the joined friends by slug.</summary>
public sealed record PreparedEvent(
    EventForm Form,
    IReadOnlyList<string> Problems,
    IReadOnlyDictionary<string, Participant> JoinedBySlug);
