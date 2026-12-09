using TheChristmasZone.Api.Shared.Text;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// The Host's event form, tidied (trimmed, slugs in lower case) and with the type's defaults filled in, ready to be
/// checked by <see cref="EventRules"/> and saved.
/// </summary>
public sealed record EventForm(
    string Title,
    EventType Type,
    int StartOffsetMinutes,
    int DurationMinutes,
    string? Where,
    string? HostSlug,
    string Agenda,
    IReadOnlyList<string> Rules,
    EventFormat Format,
    IReadOnlyList<TeamResponse> Teams,
    EventScoring Scoring,
    string? WhatToBring)
{
    /// <summary>Reads a validated request (type and start are present) against the party's current start.</summary>
    public static EventForm From(EventRequest request, DateTimeOffset partyStartsAt)
    {
        var type = request.Type!.Value;
        return new EventForm(
            request.Title.Trim(),
            type,
            EventTimes.OffsetOf(partyStartsAt, request.StartsAt!.Value),
            request.DurationMinutes ?? EventTypeDefaults.DurationMinutesFor(type),
            TextInput.Optional(request.Where),
            TextInput.Optional(request.HostSlug)?.ToLowerInvariant(),
            request.Agenda?.Trim() ?? "",
            (request.Rules ?? []).Select(rule => rule.Trim()).ToList(),
            request.Format ?? EventTypeDefaults.FormatFor(type),
            (request.Teams ?? [])
                .Select(team => new TeamResponse(
                    team.Name.Trim(),
                    (team.MemberSlugs ?? []).Select(slug => slug.Trim().ToLowerInvariant()).ToList()))
                .ToList(),
            request.Scoring ?? EventTypeDefaults.ScoringFor(type),
            TextInput.Optional(request.WhatToBring));
    }
}
