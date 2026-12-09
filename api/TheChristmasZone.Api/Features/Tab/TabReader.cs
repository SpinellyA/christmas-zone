using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.Potluck;

namespace TheChristmasZone.Api.Features.Tab;

/// <summary>Reads the seats, the joined friends and their tab settings, and works the tab out (<see cref="TabCalculator"/>).</summary>
public static class TabReader
{
    public static async Task<TabSnapshot> ReadAsync(PartyDbContext db, CancellationToken ct)
    {
        var locked = await TabLock.IsLockedAsync(db, ct);
        var people = await db.Participants
            .Where(person => person.Status == ParticipantStatus.Joined)
            .Select(ParticipantRow.FromParticipant)
            .ToDictionaryAsync(row => row.Slug, ct);
        var entries = await db.TabEntries
            .Select(entry => new TabEntryState(entry.Participant.Slug, entry.TankAmount, entry.AgreedNet, entry.IsPaid))
            .ToDictionaryAsync(entry => entry.Slug, ct);
        var seats = await db.PotluckSlots
            .OrderBy(slot => slot.Position)
            .Select(PotluckSlotResponse.FromSlot)
            .ToListAsync(ct);

        var result = TabCalculator.Calculate(
            people.Keys.Select(slug => new TabMemberInput(slug, entries.GetValueOrDefault(slug)?.TankAmount)).ToList(),
            seats.Select(seat => new TabSeat(seat.Price, seat.ClaimedBySlug, seat.Waived)).ToList());
        var potLines = seats
            .Where(seat => seat is { ClaimedBySlug: not null, Waived: false })
            .OrderBy(seat => PotluckCategories.OrderOf(seat.Category))
            .Select(seat => new PotLineResponse(seat.Id, seat.Label, seat.Category, seat.Price, seat.ClaimedBySlug!))
            .ToList();

        return new TabSnapshot(locked, result, people, entries, potLines);
    }
}
