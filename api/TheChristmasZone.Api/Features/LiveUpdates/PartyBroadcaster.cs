using Microsoft.AspNetCore.SignalR;
using TheChristmasZone.Api.Features.Announcements;

namespace TheChristmasZone.Api.Features.LiveUpdates;

/// <summary>
/// Tells the open pages that something changed, after an endpoint has saved it. A thin wrapper over the hub, so each
/// endpoint says what happened in one line, and the audience and payload of every message are decided here.
/// </summary>
public sealed class PartyBroadcaster(IHubContext<PartyHub> hub)
{
    /// <summary>An event's podium was recorded, replaced or removed. The payload's <c>gameSlug</c> is the event's slug.</summary>
    public Task ResultRecordedAsync(string eventSlug, CancellationToken ct) =>
        hub.Clients.Group(PartyHubGroups.Everyone)
            .SendAsync(PartyHubEvents.ResultRecorded, new ResultRecordedMessage(eventSlug), ct);

    public Task AnnouncementPostedAsync(AnnouncementResponse announcement, CancellationToken ct) =>
        hub.Clients.Group(PartyHubGroups.Everyone)
            .SendAsync(PartyHubEvents.AnnouncementPosted, announcement, ct);

    /// <summary>Only "something changed": never the pairs. Each friend then asks for their own match.</summary>
    public Task SecretSantaChangedAsync(CancellationToken ct) =>
        hub.Clients.Group(PartyHubGroups.Friends).SendAsync(PartyHubEvents.SecretSantaChanged, ct);

    public Task PotluckChangedAsync(Guid slotId, CancellationToken ct) =>
        hub.Clients.Group(PartyHubGroups.Friends)
            .SendAsync(PartyHubEvents.PotluckChanged, new PotluckChangedMessage(slotId), ct);

    public Task SongsChangedAsync(Guid songId, CancellationToken ct) =>
        hub.Clients.Group(PartyHubGroups.Friends)
            .SendAsync(PartyHubEvents.SongsChanged, new SongsChangedMessage(songId), ct);

    /// <summary>The activity pool changed. No payload: pages read the ideas again.</summary>
    public Task ActivityIdeasChangedAsync(CancellationToken ct) =>
        hub.Clients.Group(PartyHubGroups.Friends).SendAsync(PartyHubEvents.ActivityIdeasChanged, ct);

    /// <summary>Only the slug of who changed (public anyway): never codes or invite links. Pages read the guest list again.</summary>
    public Task GuestsChangedAsync(string slug, CancellationToken ct) =>
        hub.Clients.Group(PartyHubGroups.Everyone)
            .SendAsync(PartyHubEvents.GuestsChanged, new GuestsChangedMessage(slug), ct);

    /// <summary>An event was added, edited, removed or reordered, or its bracket moved on (slug null: several at once).</summary>
    public Task ProgramChangedAsync(string? eventSlug, CancellationToken ct) =>
        hub.Clients.Group(PartyHubGroups.Everyone)
            .SendAsync(PartyHubEvents.ProgramChanged, new ProgramChangedMessage(eventSlug), ct);

    /// <summary>The party's dates moved (so did every event's time). No payload: pages read the party and program again.</summary>
    public Task PartyChangedAsync(CancellationToken ct) =>
        hub.Clients.Group(PartyHubGroups.Everyone).SendAsync(PartyHubEvents.PartyChanged, ct);

    /// <summary>The tab changed. No payload, never an amount: money stays behind <c>GET /api/tab</c>, for friends only.</summary>
    public Task TabChangedAsync(CancellationToken ct) =>
        hub.Clients.Group(PartyHubGroups.Friends).SendAsync(PartyHubEvents.TabChanged, ct);
}
