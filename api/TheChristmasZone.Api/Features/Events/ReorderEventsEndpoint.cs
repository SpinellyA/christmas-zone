using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// <c>PUT /api/admin/events/order</c> (Host): sets every event's <c>sortOrder</c> from the list (1, 2, 3...). The program
/// is listed by start time, so the order decides between events that start at the same minute. Answers the program;
/// everyone hears <c>ProgramChanged</c> with a null slug.
/// </summary>
public sealed class ReorderEventsEndpoint(PartyDbContext db, PartyBroadcaster live)
    : Endpoint<ReorderEventsRequest, List<EventResponse>>
{
    public const string EverySlugOnce = "Send every event's slug exactly once.";

    public override void Configure()
    {
        Put("/api/admin/events/order");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(ReorderEventsRequest request, CancellationToken ct)
    {
        var slugs = (request.Slugs ?? []).Select(slug => slug.Trim().ToLowerInvariant()).ToList();
        var events = await db.PartyEvents.ToDictionaryAsync(partyEvent => partyEvent.Slug, ct);
        if (slugs.Count != events.Count || slugs.Distinct().Count() != slugs.Count || !slugs.All(events.ContainsKey))
        {
            ThrowError(EverySlugOnce);
        }

        for (var index = 0; index < slugs.Count; index++)
        {
            events[slugs[index]].SortOrder = index + 1;
        }

        await db.SaveChangesAsync(ct);
        // Saved, so the open pages should hear about it even if the Host hangs up (hence no ct).
        await live.ProgramChangedAsync(null, CancellationToken.None);

        await Send.OkAsync(await EventReader.ReadAsync(db, slug: null, withPartyState: true, ct), ct);
    }
}
