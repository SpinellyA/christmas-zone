using TheChristmasZone.Api.Features.SecretSanta;

namespace TheChristmasZone.Api.Features.Party;

/// <summary>The party's headline facts and the night's switches. There is exactly one row.</summary>
public class PartyDetails
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string ShortName { get; set; }
    public required string Tagline { get; set; }

    /// <summary>When the party starts. Every event is stored relative to this, so moving it moves the whole program.</summary>
    public DateTimeOffset StartsAt { get; set; }

    public DateTimeOffset EndsAt { get; set; }
    public bool IsDateConfirmed { get; set; }

    /// <summary>
    /// The Secret Santa draw date: wishlists are editable until then; at this moment the server draws the names among the
    /// joined friends, and wishlists lock. (It replaced the separate wishlist-lock date.)
    /// </summary>
    public DateTimeOffset SecretSantaDrawOn { get; set; }

    public DateTimeOffset GiftsDueAt { get; set; }

    /// <summary>A fallback for when there's no Gift exchange event: the program's exchange time wins (see <c>PartyDetailsReader</c>).</summary>
    public DateTimeOffset ExchangeAt { get; set; }

    public DateTimeOffset AwardsRevealAt { get; set; }
    public required string GiftBudget { get; set; }
    public List<string> SecretSantaRules { get; set; } = [];

    /// <summary>Where the Secret Santa draw is. Private: not part of the public response.</summary>
    public SecretSantaState SecretSantaState { get; set; }

    /// <summary>
    /// The draw date the automatic draw has already dealt with (drawn, or found already drawn), so it runs once per draw
    /// date, survives restarts, and doesn't fight the Host. A new draw date arms it again.
    /// </summary>
    public DateTimeOffset? AutoDrawHandledFor { get; set; }

    /// <summary>The gift exchange start the automatic reveal has already dealt with. Moving the exchange arms it again.</summary>
    public DateTimeOffset? AutoRevealHandledFor { get; set; }

    /// <summary>The Host locked The Tab while collecting: prices, claims, waivers and tanks can't change.</summary>
    public bool TabLocked { get; set; }
}
