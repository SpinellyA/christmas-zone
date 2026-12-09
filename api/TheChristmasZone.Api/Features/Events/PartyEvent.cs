using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// One block of the night with an agenda: dinner, a game, the Tekken tournament, the gift exchange, a toast.
/// Its start is stored as minutes after the party starts, so moving the party moves the whole program with it.
/// (Named <c>PartyEvent</c> because <c>event</c> is a C# keyword.)
/// </summary>
[Index(nameof(Slug), IsUnique = true)]
public class PartyEvent
{
    public int Id { get; set; }

    /// <summary>Its address, e.g. "tekken-tournament". Made from the title when it's created and never changed.</summary>
    public required string Slug { get; set; }

    public required string Title { get; set; }
    public EventType Type { get; set; }

    /// <summary>Minutes after the party starts (0 = the moment it starts). See <see cref="EventTimes"/>.</summary>
    public int StartOffsetMinutes { get; set; }

    public int DurationMinutes { get; set; }

    /// <summary>Where in the venue, e.g. "Living room". Optional.</summary>
    public string? Where { get; set; }

    /// <summary>The guest hosting or MCing it. Optional.</summary>
    public int? HostId { get; set; }
    public Participant? Host { get; set; }

    /// <summary>What happens, in a few sentences.</summary>
    public string Agenda { get; set; } = "";

    public List<string> Rules { get; set; } = [];
    public EventFormat Format { get; set; }

    /// <summary>Only for the Teams format.</summary>
    public List<Team> Teams { get; set; } = [];

    public EventScoring Scoring { get; set; }
    public string? WhatToBring { get; set; }

    /// <summary>Breaks ties between events that start at the same minute. Set by the Host's reorder.</summary>
    public int SortOrder { get; set; }
}
