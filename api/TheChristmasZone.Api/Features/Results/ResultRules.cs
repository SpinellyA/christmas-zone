using TheChristmasZone.Api.Features.Events;

namespace TheChristmasZone.Api.Features.Results;

/// <summary>
/// Checks that a podium the Host types in fits its event: a team event takes whole teams, a pair event two partners,
/// any other event one person per place, everyone has joined the party, and nobody is on the podium twice.
/// Only Podium-scored events take a typed-in result: a tournament's comes from its bracket.
/// </summary>
public static class ResultRules
{
    public const string NoPoints = "This event doesn't award points, so there's no result to record.";
    public const string FromTheBracket = "A tournament's podium comes from its bracket. Record the matches instead.";
    public const string NotOnGuestList = "Someone on the podium isn't on the guest list, or hasn't joined yet.";
    public const string OnThePodiumTwice = "Someone is on the podium twice. Pick different people for each place.";

    /// <summary>What's wrong with this podium, in plain words; empty when it's fine.</summary>
    public static List<string> ProblemsWith(
        EventShape shape,
        IReadOnlyList<PlacementInput> placements,
        IReadOnlySet<string> guestList)
    {
        switch (shape.Scoring)
        {
            case EventScoring.None:
                return [NoPoints];
            case EventScoring.Tournament:
                return [FromTheBracket];
        }

        var problems = placements
            .OrderBy(placement => placement.Place)
            .Select(placement => ShapeProblem(shape, placement))
            .OfType<string>()
            .ToList();

        var everyone = placements.SelectMany(placement => placement.ParticipantSlugs).ToList();
        if (!everyone.All(guestList.Contains))
        {
            problems.Add(NotOnGuestList);
        }

        if (everyone.Distinct().Count() != everyone.Count)
        {
            problems.Add(OnThePodiumTwice);
        }

        return problems;
    }

    /// <summary>"1st", "2nd", "3rd".</summary>
    public static string OrdinalOf(int place) => place switch
    {
        1 => "1st",
        2 => "2nd",
        3 => "3rd",
        _ => $"{place}th"
    };

    private static string? ShapeProblem(EventShape shape, PlacementInput placement)
    {
        var ordinal = OrdinalOf(placement.Place);
        switch (shape.Format)
        {
            case EventFormat.Teams:
                if (placement.TeamName is null || !shape.TeamMembers.TryGetValue(placement.TeamName, out var members))
                {
                    return $"{ordinal} place has to be one of this event's teams.";
                }

                return members.Order().SequenceEqual(placement.ParticipantSlugs.Order())
                    ? null
                    : $"{ordinal} place should list everyone on {placement.TeamName}.";

            case EventFormat.Pairs:
                return placement.ParticipantSlugs.Count == 2 ? null : $"{ordinal} place needs both partners.";

            default:
                return placement.ParticipantSlugs.Count == 1 ? null : $"{ordinal} place takes one person.";
        }
    }
}
