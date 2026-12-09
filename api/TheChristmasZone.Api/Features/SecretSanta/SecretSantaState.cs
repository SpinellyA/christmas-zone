namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>Names not drawn yet, drawn (each friend sees only their match), or the full circle revealed.</summary>
public enum SecretSantaState
{
    NotDrawn,
    Drawn,
    Revealed
}
