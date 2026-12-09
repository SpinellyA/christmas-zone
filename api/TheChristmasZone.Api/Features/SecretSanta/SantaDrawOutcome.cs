namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>How a draw went.</summary>
public enum SantaDrawOutcome
{
    /// <summary>A new ring was saved and the state is Drawn (wishlists locked).</summary>
    Drawn,

    /// <summary>Fewer than three joined people: nothing changed.</summary>
    NotEnoughPeople,

    /// <summary>The circle is already revealed: nothing changed.</summary>
    AlreadyRevealed
}
