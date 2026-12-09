using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.SecretSanta;

namespace TheChristmasZone.Api.Tests.TestData;

/// <summary>Everyone's test wishlist (the old mock seed). Sky has four wishes, Mika three, everyone else two.</summary>
public static class TestWishlists
{
    public static List<WishlistItem> Create(IReadOnlyDictionary<string, Participant> participantsBySlug)
    {
        var wishlists = new Dictionary<string, (string Title, string? Note, string? PriceHint)[]>
        {
            ["sky"] =
            [
                ("Fuzzy winter socks", "The thicker the better", "~₱300"),
                ("A puzzle book", "Logic puzzles, not crosswords", "~₱400"),
                ("Hot chocolate sampler", null, "~₱500"),
                ("Desk plant, small", null, "~₱350")
            ],
            ["mika"] =
            [
                ("Mini instant-camera film pack", null, "~₱800"),
                ("Glow-in-the-dark star stickers", null, "~₱200"),
                ("Any good mystery novel", "Surprise me", null)
            ],
            ["andi"] = [("Board game expansion", "Ask Sam which one", null), ("Coaster set", null, null)],
            ["bea"] = [("Warm-white fairy lights", null, null), ("Washi tape set", null, null)],
            ["dana"] = [("Pocket stopwatch", null, null), ("Space-themed mug", null, null)],
            ["drew"] = [("Cookie cutter set", null, null), ("Fancy sea salt", null, null)],
            ["faye"] = [("Film roll (any ISO)", null, null), ("Camera strap", null, null)],
            ["pia"] = [("Wired earphones", "The cheap reliable kind", null), ("Vinyl-style coaster", null, null)],
            ["sam"] = [("Deck of cards with a weird design", null, null), ("Tiny trophy", null, null)],
            ["tala"] = [("Noise-maker party horn", null, null), ("Scrunchies", null, null)],
            ["toni"] = [("Comic book", null, null), ("Gift-wrap kit", null, null)],
            ["dex"] = [("Scarf", "I know, I know", null), ("Lip balm", null, null)]
        };

        return wishlists
            .SelectMany(wishlist => wishlist.Value.Select((item, index) => new WishlistItem
            {
                Id = Guid.NewGuid(),
                Participant = participantsBySlug[wishlist.Key],
                Position = index + 1,
                Title = item.Title,
                Note = item.Note,
                PriceHint = item.PriceHint
            }))
            .ToList();
    }
}
