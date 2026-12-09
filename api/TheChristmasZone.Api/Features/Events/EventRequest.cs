namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// The Host's event form: <c>POST /api/admin/events</c> (create) and <c>PUT /api/admin/events/{slug}</c> (replace).
/// Fields left out (null) get the type's defaults (<see cref="EventTypeDefaults"/>); an update replaces every field.
/// </summary>
public sealed record EventRequest
{
    /// <summary>From the route on an update; ignored on create (the slug is made from the title).</summary>
    public string Slug { get; init; } = "";

    public string Title { get; init; } = "";
    public EventType? Type { get; init; }

    /// <summary>A real (UTC) time inside the party. Stored as minutes after the party starts.</summary>
    public DateTimeOffset? StartsAt { get; init; }

    public int? DurationMinutes { get; init; }
    public string? Where { get; init; }
    public string? HostSlug { get; init; }
    public string? Agenda { get; init; }
    public IReadOnlyList<string>? Rules { get; init; }
    public EventFormat? Format { get; init; }
    public IReadOnlyList<TeamResponse>? Teams { get; init; }
    public EventScoring? Scoring { get; init; }
    public string? WhatToBring { get; init; }
}
