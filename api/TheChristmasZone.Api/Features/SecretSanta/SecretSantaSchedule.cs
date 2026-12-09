namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// The rule behind the automatic Secret Santa: at the draw date, draw the names (once per draw date); when the gift
/// exchange starts, reveal the ring (once per exchange start). "Once" is remembered in the database, so it's safe across
/// restarts and never fights the Host: if the Host hides the ring again after the reveal, it stays hidden. Moving the
/// draw date or the exchange arms that step again.
/// </summary>
public static class SecretSantaSchedule
{
    public static SantaScheduleStep NextStep(SantaScheduleFacts facts)
    {
        if (facts.Now >= facts.DrawAt && facts.DrawHandledFor != facts.DrawAt)
        {
            if (facts.State != SecretSantaState.NotDrawn)
            {
                return SantaScheduleStep.MarkDrawHandled;
            }

            return facts.JoinedCount >= SecretSantaDraw.MinimumPeople
                ? SantaScheduleStep.Draw
                : SantaScheduleStep.WaitForPeople;
        }

        if (facts.ExchangeStartsAt is { } exchange && facts.Now >= exchange && facts.RevealHandledFor != exchange)
        {
            return facts.State == SecretSantaState.Drawn ? SantaScheduleStep.Reveal : SantaScheduleStep.MarkRevealHandled;
        }

        return SantaScheduleStep.Nothing;
    }
}
