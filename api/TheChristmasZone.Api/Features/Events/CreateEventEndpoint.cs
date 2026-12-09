using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// <c>POST /api/admin/events</c> (Host): adds an event to the program. Fields left out get the type's defaults. Its slug
/// is made from the title. Answers 201 with the event as saved; everyone hears <c>ProgramChanged</c>.
/// </summary>
public sealed class CreateEventEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<EventRequest, EventResponse>
{
    public override void Configure()
    {
        Post("/api/admin/events");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(EventRequest request, CancellationToken ct)
    {
        var prepared = await EventEditing.PrepareAsync(db, request, ct);
        foreach (var problem in prepared.Problems)
        {
            AddError(problem);
        }

        ThrowIfAnyErrors();

        var lastSortOrder = await db.PartyEvents.MaxAsync(existing => (int?)existing.SortOrder, ct) ?? 0;
        var partyEvent = new PartyEvent
        {
            Slug = await EventSlugs.UniqueForAsync(db, prepared.Form.Title, ct),
            Title = prepared.Form.Title,
            SortOrder = lastSortOrder + 1
        };
        EventEditing.Apply(partyEvent, prepared.Form, prepared.JoinedBySlug);
        db.PartyEvents.Add(partyEvent);
        await db.SaveChangesAsync(ct);
        // Saved, so the open pages should hear about it even if the Host hangs up (hence no ct).
        await live.ProgramChangedAsync(partyEvent.Slug, CancellationToken.None);

        var saved = await EventReader.ReadOneAsync(db, partyEvent.Slug, withPartyState: true, ct);
        await Send.ResponseAsync(saved!, StatusCodes.Status201Created, ct);
    }
}
