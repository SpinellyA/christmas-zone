using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>Shared by creating and editing an event: read the form against the party, then copy it onto the row.</summary>
public static class EventEditing
{
    public static async Task<PreparedEvent> PrepareAsync(PartyDbContext db, EventRequest request, CancellationToken ct)
    {
        var party = await db.PartyDetails.Select(details => new { details.StartsAt, details.EndsAt }).SingleAsync(ct);
        var form = EventForm.From(request, party.StartsAt);
        var joined = await db.Participants
            .Where(person => person.Status == ParticipantStatus.Joined)
            .ToDictionaryAsync(person => person.Slug, ct);

        var problems = EventRules.ProblemsWith(
            form, EventTimes.PartyLengthMinutes(party.StartsAt, party.EndsAt), joined.Keys.ToHashSet());
        return new PreparedEvent(form, problems, joined);
    }

    /// <summary>Copies a checked form onto the event, replacing its teams. The slug and sort order stay as they are.</summary>
    public static void Apply(PartyEvent target, EventForm form, IReadOnlyDictionary<string, Participant> joinedBySlug)
    {
        target.Title = form.Title;
        target.Type = form.Type;
        target.StartOffsetMinutes = form.StartOffsetMinutes;
        target.DurationMinutes = form.DurationMinutes;
        target.Where = form.Where;
        target.Host = form.HostSlug is null ? null : joinedBySlug[form.HostSlug];
        target.HostId = target.Host?.Id;
        target.Agenda = form.Agenda;
        target.Rules = [.. form.Rules];
        target.Format = form.Format;
        target.Scoring = form.Scoring;
        target.WhatToBring = form.WhatToBring;

        target.Teams.Clear(); // the old teams (and their members) are deleted with them
        target.Teams.AddRange(form.Teams.Select((team, teamIndex) => new Team
        {
            Position = teamIndex + 1,
            Name = team.Name,
            Members = team.MemberSlugs
                .Select((slug, memberIndex) => new TeamMember
                {
                    Participant = joinedBySlug[slug],
                    Position = memberIndex + 1
                })
                .ToList()
        }));
    }
}
