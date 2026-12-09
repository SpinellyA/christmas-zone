using TheChristmasZone.Api.Features.Brackets;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// One event on the program. Times are real (UTC); <see cref="StartOffsetMinutes"/> is how they're stored (minutes after
/// the party starts). <see cref="Results"/> and <see cref="Bracket"/> are only sent to signed-in friends and the TV;
/// the public gets null.
/// </summary>
public sealed record EventResponse(
    string Slug,
    string Title,
    EventType Type,
    DateTimeOffset StartsAt,
    DateTimeOffset EndsAt,
    int StartOffsetMinutes,
    int DurationMinutes,
    string? Where,
    string? HostSlug,
    string Agenda,
    IReadOnlyList<string> Rules,
    EventFormat Format,
    IReadOnlyList<TeamResponse> Teams,
    EventScoring Scoring,
    string? WhatToBring,
    int SortOrder,
    EventResultResponse? Results,
    BracketResponse? Bracket);
