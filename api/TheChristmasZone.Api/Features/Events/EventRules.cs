namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// Checks an event form against the party and the guest list: it starts during the party, teams only for the Teams
/// format (with different names and nobody twice), everyone named has joined, and a tournament is one-on-one.
/// No overlap check: two things can happen at once in different rooms.
/// </summary>
public static class EventRules
{
    public const string StartsOutsideParty = "Events have to start during the party, between its start and its end.";
    public const string TeamsOnlyForTeamsFormat = "Teams are only for the Teams format.";
    public const string TeamNamesRepeat = "Give every team a different name.";
    public const string SomeoneOnTwoTeams = "Someone is on two teams (or twice on one). Each person goes on one team.";
    public const string TeamMemberNotJoined = "Everyone on a team has to have joined the party.";
    public const string HostNotJoined = "The host has to be someone who has joined the party.";
    public const string TournamentIsSolo = "A tournament bracket is one person against another, so its format has to be Solo.";

    /// <summary>What's wrong with this form, in plain words; empty when it's fine.</summary>
    public static List<string> ProblemsWith(EventForm form, int partyLengthMinutes, IReadOnlySet<string> joinedSlugs)
    {
        var problems = new List<string>();

        if (!EventTimes.StartsWithinParty(form.StartOffsetMinutes, partyLengthMinutes))
        {
            problems.Add(StartsOutsideParty);
        }

        if (form.Teams.Count > 0 && form.Format != EventFormat.Teams)
        {
            problems.Add(TeamsOnlyForTeamsFormat);
        }

        var teamNames = form.Teams.Select(team => team.Name.ToLowerInvariant()).ToList();
        if (teamNames.Distinct().Count() != teamNames.Count)
        {
            problems.Add(TeamNamesRepeat);
        }

        var members = form.Teams.SelectMany(team => team.MemberSlugs).ToList();
        if (members.Distinct().Count() != members.Count)
        {
            problems.Add(SomeoneOnTwoTeams);
        }

        if (!members.All(joinedSlugs.Contains))
        {
            problems.Add(TeamMemberNotJoined);
        }

        if (form.HostSlug is { } host && !joinedSlugs.Contains(host))
        {
            problems.Add(HostNotJoined);
        }

        if (form.Scoring == EventScoring.Tournament && form.Format != EventFormat.Solo)
        {
            problems.Add(TournamentIsSolo);
        }

        return problems;
    }
}
