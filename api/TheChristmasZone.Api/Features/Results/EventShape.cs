using TheChristmasZone.Api.Features.Events;

namespace TheChristmasZone.Api.Features.Results;

/// <summary>What a podium has to fit: the event's format, how it scores, and its teams (name to member slugs).</summary>
public sealed record EventShape(
    EventFormat Format,
    EventScoring Scoring,
    IReadOnlyDictionary<string, IReadOnlyList<string>> TeamMembers)
{
    /// <summary>The shape of an event loaded with its teams and their members.</summary>
    public static EventShape Of(PartyEvent partyEvent) => new(
        partyEvent.Format,
        partyEvent.Scoring,
        partyEvent.Teams.ToDictionary(
            team => team.Name,
            IReadOnlyList<string> (team) => team.Members
                .OrderBy(member => member.Position)
                .Select(member => member.Participant.Slug)
                .ToList()));
}
