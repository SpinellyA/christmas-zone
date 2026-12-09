using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.Party;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// One check of the automatic Secret Santa (see <see cref="SecretSantaSchedule"/>): reads the facts, does the step that's
/// due, and remembers it in the database. <see cref="SecretSantaScheduler"/> runs it every half minute.
/// </summary>
public sealed class SecretSantaAutopilot(
    PartyDbContext db,
    TimeProvider clock,
    PartyBroadcaster live,
    ILogger<SecretSantaAutopilot> logger)
{
    /// <returns>The step it took.</returns>
    public async Task<SantaScheduleStep> RunOnceAsync(CancellationToken ct)
    {
        var party = await db.PartyDetails.SingleAsync(ct);
        var exchangeStartsAt = await GiftExchangeTime.StartAsync(db, party.StartsAt, ct);
        var facts = new SantaScheduleFacts(
            clock.GetUtcNow(),
            party.SecretSantaState,
            party.SecretSantaDrawOn,
            party.AutoDrawHandledFor,
            exchangeStartsAt,
            party.AutoRevealHandledFor,
            await db.Participants.CountAsync(person => person.Status == ParticipantStatus.Joined, ct));

        var step = SecretSantaSchedule.NextStep(facts);
        switch (step)
        {
            case SantaScheduleStep.Draw:
                if (await SantaDrawing.DrawAsync(db, Random.Shared, ct) == SantaDrawOutcome.Drawn)
                {
                    party.AutoDrawHandledFor = facts.DrawAt;
                    await db.SaveChangesAsync(ct);
                    logger.LogInformation("Drew the Secret Santa names automatically at the draw date.");
                    await live.SecretSantaChangedAsync(CancellationToken.None);
                }

                break;

            case SantaScheduleStep.MarkDrawHandled:
                party.AutoDrawHandledFor = facts.DrawAt;
                await db.SaveChangesAsync(ct);
                break;

            case SantaScheduleStep.Reveal:
                party.SecretSantaState = SecretSantaState.Revealed;
                party.AutoRevealHandledFor = facts.ExchangeStartsAt;
                await db.SaveChangesAsync(ct);
                logger.LogInformation("Revealed the Secret Santa ring: the gift exchange has started.");
                await live.SecretSantaChangedAsync(CancellationToken.None);
                break;

            case SantaScheduleStep.MarkRevealHandled:
                party.AutoRevealHandledFor = facts.ExchangeStartsAt;
                await db.SaveChangesAsync(ct);
                break;
        }

        return step;
    }
}
