using TheChristmasZone.Api.Features.Party;
using TheChristmasZone.Api.Features.SecretSanta;

namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>The party-row values tests move around (dates, the draw, the tab lock), so they can be put back.</summary>
public sealed record PartyDetailsSnapshot(
    DateTimeOffset StartsAt,
    DateTimeOffset EndsAt,
    DateTimeOffset SecretSantaDrawOn,
    DateTimeOffset GiftsDueAt,
    DateTimeOffset ExchangeAt,
    DateTimeOffset AwardsRevealAt,
    SecretSantaState SecretSantaState,
    DateTimeOffset? AutoDrawHandledFor,
    DateTimeOffset? AutoRevealHandledFor,
    bool TabLocked)
{
    public static PartyDetailsSnapshot Of(PartyDetails party) =>
        new(party.StartsAt, party.EndsAt, party.SecretSantaDrawOn, party.GiftsDueAt, party.ExchangeAt, party.AwardsRevealAt,
            party.SecretSantaState, party.AutoDrawHandledFor, party.AutoRevealHandledFor, party.TabLocked);

    public void ApplyTo(PartyDetails party)
    {
        party.StartsAt = StartsAt;
        party.EndsAt = EndsAt;
        party.SecretSantaDrawOn = SecretSantaDrawOn;
        party.GiftsDueAt = GiftsDueAt;
        party.ExchangeAt = ExchangeAt;
        party.AwardsRevealAt = AwardsRevealAt;
        party.SecretSantaState = SecretSantaState;
        party.AutoDrawHandledFor = AutoDrawHandledFor;
        party.AutoRevealHandledFor = AutoRevealHandledFor;
        party.TabLocked = TabLocked;
    }
}
