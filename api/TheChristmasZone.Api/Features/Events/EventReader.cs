using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Brackets;
using TheChristmasZone.Api.Features.Results;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// Reads the program as the API sends it: every event (or one), in start order, with real times worked out from the
/// party's stored start. Shared by the reads and by the Host's writes, which answer with the event as saved.
/// </summary>
public static class EventReader
{
    /// <param name="slug">One event, or null for all of them.</param>
    /// <param name="withPartyState">Include results and brackets (signed-in friends and the TV only).</param>
    public static async Task<List<EventResponse>> ReadAsync(
        PartyDbContext db,
        string? slug,
        bool withPartyState,
        CancellationToken ct)
    {
        var partyStartsAt = await db.PartyDetails.Select(party => party.StartsAt).SingleAsync(ct);

        var query = db.PartyEvents.AsNoTracking().AsSplitQuery()
            .Include(partyEvent => partyEvent.Host)
            .Include(partyEvent => partyEvent.Teams).ThenInclude(team => team.Members).ThenInclude(member => member.Participant)
            .AsQueryable();
        if (slug is not null)
        {
            query = query.Where(partyEvent => partyEvent.Slug == slug);
        }

        var events = await query
            .OrderBy(partyEvent => partyEvent.StartOffsetMinutes)
            .ThenBy(partyEvent => partyEvent.SortOrder)
            .ThenBy(partyEvent => partyEvent.Id)
            .ToListAsync(ct);

        var ids = events.Select(partyEvent => partyEvent.Id).ToList();
        var results = withPartyState ? await ReadResultsAsync(db, ids, ct) : new Dictionary<int, EventResultResponse>();
        var brackets = withPartyState ? await BracketStore.ReadBracketsAsync(db, ids, ct) : new Dictionary<int, BracketResponse>();

        return events
            .Select(partyEvent => new EventResponse(
                partyEvent.Slug,
                partyEvent.Title,
                partyEvent.Type,
                EventTimes.StartOf(partyStartsAt, partyEvent.StartOffsetMinutes),
                EventTimes.EndOf(partyStartsAt, partyEvent.StartOffsetMinutes, partyEvent.DurationMinutes),
                partyEvent.StartOffsetMinutes,
                partyEvent.DurationMinutes,
                partyEvent.Where,
                partyEvent.Host?.Slug,
                partyEvent.Agenda,
                partyEvent.Rules,
                partyEvent.Format,
                partyEvent.Teams
                    .OrderBy(team => team.Position)
                    .Select(team => new TeamResponse(
                        team.Name,
                        team.Members.OrderBy(member => member.Position).Select(member => member.Participant.Slug).ToList()))
                    .ToList(),
                partyEvent.Scoring,
                partyEvent.WhatToBring,
                partyEvent.SortOrder,
                results.GetValueOrDefault(partyEvent.Id),
                brackets.GetValueOrDefault(partyEvent.Id)))
            .ToList();
    }

    /// <summary>One event as the API sends it, or null if there's no such slug.</summary>
    public static async Task<EventResponse?> ReadOneAsync(PartyDbContext db, string slug, bool withPartyState, CancellationToken ct) =>
        (await ReadAsync(db, slug, withPartyState, ct)).SingleOrDefault();

    private static async Task<Dictionary<int, EventResultResponse>> ReadResultsAsync(
        PartyDbContext db,
        IReadOnlyCollection<int> eventIds,
        CancellationToken ct) =>
        await db.EventResults
            .Where(result => eventIds.Contains(result.EventId))
            .Select(result => new
            {
                result.EventId,
                Response = new EventResultResponse(
                    result.RecordedAt,
                    result.Placements
                        .OrderBy(placement => placement.Place)
                        .Select(placement => new PodiumPlaceResponse(
                            placement.Place,
                            placement.Members
                                .OrderBy(member => member.Position)
                                .Select(member => member.Participant.Slug)
                                .ToList(),
                            placement.TeamName))
                        .ToList())
            })
            .ToDictionaryAsync(row => row.EventId, row => row.Response, ct);
}
