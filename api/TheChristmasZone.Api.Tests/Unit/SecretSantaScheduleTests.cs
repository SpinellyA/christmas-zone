using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>
/// The automatic Secret Santa, step by step on a clock the test moves by hand: draw at the draw date (once), wait while
/// fewer than three have joined, reveal when the gift exchange starts (once), and never fight the Host.
/// </summary>
public sealed class SecretSantaScheduleTests
{
    private static readonly DateTimeOffset DrawAt = new(2026, 12, 9, 12, 0, 0, TimeSpan.Zero);
    private static readonly DateTimeOffset ExchangeAt = new(2026, 12, 26, 14, 45, 0, TimeSpan.Zero);

    private readonly ManualClock _clock = new(DrawAt.AddMinutes(-1));

    private SantaScheduleFacts Facts(
        SecretSantaState state = SecretSantaState.NotDrawn,
        DateTimeOffset? drawHandledFor = null,
        DateTimeOffset? revealHandledFor = null,
        int joined = 12,
        DateTimeOffset? exchangeAt = null) =>
        new(_clock.GetUtcNow(), state, DrawAt, drawHandledFor, exchangeAt ?? ExchangeAt, revealHandledFor, joined);

    [Fact]
    public void Nothing_happens_before_the_draw_date()
    {
        Assert.Equal(SantaScheduleStep.Nothing, SecretSantaSchedule.NextStep(Facts()));
    }

    [Fact]
    public void At_the_draw_date_the_names_are_drawn_once()
    {
        _clock.Advance(TimeSpan.FromMinutes(1));

        Assert.Equal(SantaScheduleStep.Draw, SecretSantaSchedule.NextStep(Facts()));
        // After the draw: it's Drawn and handled for this date, so the next checks do nothing.
        _clock.Advance(TimeSpan.FromSeconds(30));
        Assert.Equal(SantaScheduleStep.Nothing,
            SecretSantaSchedule.NextStep(Facts(SecretSantaState.Drawn, drawHandledFor: DrawAt)));
    }

    [Fact]
    public void With_fewer_than_three_joined_it_keeps_waiting_and_draws_once_there_are_three()
    {
        _clock.Advance(TimeSpan.FromHours(1));

        Assert.Equal(SantaScheduleStep.WaitForPeople, SecretSantaSchedule.NextStep(Facts(joined: 2)));
        _clock.Advance(TimeSpan.FromSeconds(30));
        Assert.Equal(SantaScheduleStep.WaitForPeople, SecretSantaSchedule.NextStep(Facts(joined: 2)));
        Assert.Equal(SantaScheduleStep.Draw, SecretSantaSchedule.NextStep(Facts(joined: 3)));
    }

    [Fact]
    public void If_the_Host_drew_early_the_draw_date_is_only_noted()
    {
        _clock.Advance(TimeSpan.FromMinutes(5));

        Assert.Equal(SantaScheduleStep.MarkDrawHandled, SecretSantaSchedule.NextStep(Facts(SecretSantaState.Drawn)));
    }

    [Fact]
    public void A_handled_draw_date_is_not_drawn_again_even_if_the_Host_sets_it_back_to_not_drawn()
    {
        _clock.Advance(TimeSpan.FromDays(1));

        Assert.Equal(SantaScheduleStep.Nothing,
            SecretSantaSchedule.NextStep(Facts(SecretSantaState.NotDrawn, drawHandledFor: DrawAt)));
        // A new draw date arms it again.
        Assert.Equal(SantaScheduleStep.Draw,
            SecretSantaSchedule.NextStep(Facts(SecretSantaState.NotDrawn, drawHandledFor: DrawAt.AddDays(-3))));
    }

    [Fact]
    public void The_ring_is_revealed_when_the_gift_exchange_starts_and_only_once()
    {
        var drawn = Facts(SecretSantaState.Drawn, drawHandledFor: DrawAt);
        _clock.Advance(ExchangeAt - _clock.GetUtcNow() - TimeSpan.FromSeconds(1));
        Assert.Equal(SantaScheduleStep.Nothing, SecretSantaSchedule.NextStep(drawn with { Now = _clock.GetUtcNow() }));

        _clock.Advance(TimeSpan.FromSeconds(1));
        Assert.Equal(SantaScheduleStep.Reveal, SecretSantaSchedule.NextStep(drawn with { Now = _clock.GetUtcNow() }));

        // The Host hid it again after the reveal: it stays hidden.
        Assert.Equal(SantaScheduleStep.Nothing, SecretSantaSchedule.NextStep(
            Facts(SecretSantaState.Drawn, drawHandledFor: DrawAt, revealHandledFor: ExchangeAt)));
    }

    [Fact]
    public void An_exchange_without_a_draw_or_after_the_Hosts_own_reveal_is_only_noted()
    {
        _clock.Advance(ExchangeAt - _clock.GetUtcNow());

        Assert.Equal(SantaScheduleStep.MarkRevealHandled,
            SecretSantaSchedule.NextStep(Facts(SecretSantaState.Revealed, drawHandledFor: DrawAt)));
    }

    [Fact]
    public void Moving_the_exchange_arms_the_reveal_again_and_no_exchange_means_no_reveal()
    {
        _clock.Advance(ExchangeAt.AddHours(2) - _clock.GetUtcNow());
        var movedExchange = ExchangeAt.AddHours(1);

        Assert.Equal(SantaScheduleStep.Reveal, SecretSantaSchedule.NextStep(
            Facts(SecretSantaState.Drawn, drawHandledFor: DrawAt, revealHandledFor: ExchangeAt, exchangeAt: movedExchange)));
        Assert.Equal(SantaScheduleStep.Nothing, SecretSantaSchedule.NextStep(
            Facts(SecretSantaState.Drawn, drawHandledFor: DrawAt) with { ExchangeStartsAt = null }));
    }
}
