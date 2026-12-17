namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>Why a swap is refused. None of these may hint at who anyone's Secret Santa is.</summary>
public static class SantaSwapMessages
{
    public const string NotNow = "You can only swap while the names are drawn and not yet revealed.";
    public const string NotInTheDraw = "Swaps are only between people in this draw.";
    public const string Yourself = "You can't swap with yourself.";
    public const string YourOwnMatch = "You're buying for them, so a swap would have them buying for themselves.";
    public const string AlreadyAsked = "You already have a request waiting. Cancel it first.";
    public const string TheyAskedFirst = "They already asked you. Answer their request instead.";
    public const string WouldNotWork = "This swap wouldn't work with the draw, so nothing changed.";
}
