namespace TheChristmasZone.Api.Features.Brackets;

/// <summary>Where a bracket match is.</summary>
public enum BracketMatchStatus
{
    /// <summary>One or both players aren't known yet (an earlier match is still to be played).</summary>
    Waiting,

    /// <summary>Both players are known; the Host can record the winner.</summary>
    Ready,

    /// <summary>The Host recorded the winner.</summary>
    Decided,

    /// <summary>Only one player (the bracket was filled up to a power of 2): they go through without playing.</summary>
    Bye
}
