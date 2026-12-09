using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Shared.WebApp;

/// <summary>Looks up the person (and the party's name) behind a player card's address, for its link preview.</summary>
public sealed class PlayerCardMetaReader(PartyDbContext db)
{
    /// <summary>
    /// The preview for <paramref name="path"/>: the person's own for a player card, the party's for an unknown slug,
    /// and null for any address that isn't a player card (its page keeps whatever the app shell has).
    /// </summary>
    public async Task<PageMeta?> ReadAsync(PathString path, CancellationToken ct)
    {
        var slug = PlayerCardMeta.SlugFrom(path);
        if (slug is null)
        {
            return null;
        }

        var party = await db.PartyDetails
            .Select(details => new { details.Name, details.Tagline })
            .FirstOrDefaultAsync(ct);
        if (party is null)
        {
            return null;
        }

        var person = await db.Participants
            .Where(participant => participant.Slug == slug)
            .Select(participant => new { participant.Tag, participant.FullName, participant.Status })
            .FirstOrDefaultAsync(ct);

        return person is null
            ? PlayerCardMeta.Generic(party.Name, party.Tagline)
            : PlayerCardMeta.For(person.Tag, person.FullName, person.Status, party.Name);
    }
}
