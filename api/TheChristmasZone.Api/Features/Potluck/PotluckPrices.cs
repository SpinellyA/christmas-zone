namespace TheChristmasZone.Api.Features.Potluck;

/// <summary>Prices are whole pesos (PHP), from ₱0 (not priced yet, or free) up to a sane maximum.</summary>
public static class PotluckPrices
{
    public const int Max = 1_000_000;

    public const string OutOfRange = "A price is a whole number of pesos from 0 to 1,000,000.";

    public static bool IsValid(int price) => price is >= 0 and <= Max;
}
