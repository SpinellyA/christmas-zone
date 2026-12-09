namespace TheChristmasZone.Api.Features.Potluck;

/// <summary>The potluck's refusals, in plain words.</summary>
public static class PotluckMessages
{
    public const string AlreadyClaimed = "Someone just claimed that seat. Pick another one.";
    public const string NotYourClaim = "That seat isn't yours.";
    public const string CannotDelete = "Only whoever opened a seat (while nobody has claimed it) or the Host can remove it.";
}
