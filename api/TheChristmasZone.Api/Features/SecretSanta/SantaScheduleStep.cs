namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>What the automatic Secret Santa schedule should do next.</summary>
public enum SantaScheduleStep
{
    /// <summary>Nothing is due.</summary>
    Nothing,

    /// <summary>The draw date has come and the names aren't drawn: draw them now.</summary>
    Draw,

    /// <summary>The draw date has come but fewer than three have joined: keep trying (the Host sees why).</summary>
    WaitForPeople,

    /// <summary>The draw date has come and the names were already drawn (the Host drew early): just note it's handled.</summary>
    MarkDrawHandled,

    /// <summary>The gift exchange has started and the ring is drawn: reveal it.</summary>
    Reveal,

    /// <summary>The gift exchange has started but there's nothing to reveal (or the Host already did): note it's handled.</summary>
    MarkRevealHandled
}
