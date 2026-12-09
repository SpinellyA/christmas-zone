using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Participants;

/// <summary>Picks a new person's glow colour from the colours already on the guest list (see <see cref="GlowPalette.DefaultFor"/>).</summary>
public static class DefaultGlowColor
{
    public static async Task<string> ForAsync(PartyDbContext db, string slug, CancellationToken ct)
    {
        var colorsInUse = await db.Participants.Select(person => person.Color).ToListAsync(ct);
        return GlowPalette.DefaultFor(slug, colorsInUse);
    }
}
