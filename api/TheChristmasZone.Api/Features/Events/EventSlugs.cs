using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// An event's slug, made from its title the same way a person's is made from their tag ("Tekken Tournament" is
/// "tekken-tournament", then "tekken-tournament-2" if taken). Made once and never changed, so links keep working.
/// </summary>
public static class EventSlugs
{
    public static async Task<string> UniqueForAsync(PartyDbContext db, string title, CancellationToken ct)
    {
        var baseSlug = ParticipantSlugs.BaseFor(title);
        var taken = await db.PartyEvents
            .Where(partyEvent => partyEvent.Slug == baseSlug || partyEvent.Slug.StartsWith(baseSlug + "-"))
            .Select(partyEvent => partyEvent.Slug)
            .ToListAsync(ct);

        // "order" would clash with PUT /api/admin/events/order.
        return ParticipantSlugs.FirstFree(baseSlug, new HashSet<string>(taken) { ReservedSlug });
    }

    public const string ReservedSlug = "order";
}
