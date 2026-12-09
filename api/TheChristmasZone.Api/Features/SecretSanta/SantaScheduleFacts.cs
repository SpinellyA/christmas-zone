namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>What the automatic schedule decides from.</summary>
/// <param name="Now">The server's clock.</param>
/// <param name="DrawHandledFor">The draw date already dealt with, if any.</param>
/// <param name="ExchangeStartsAt">When the Gift exchange event starts; null if the program has none.</param>
/// <param name="RevealHandledFor">The exchange start already dealt with, if any.</param>
/// <param name="JoinedCount">How many people have joined.</param>
public sealed record SantaScheduleFacts(
    DateTimeOffset Now,
    SecretSantaState State,
    DateTimeOffset DrawAt,
    DateTimeOffset? DrawHandledFor,
    DateTimeOffset? ExchangeStartsAt,
    DateTimeOffset? RevealHandledFor,
    int JoinedCount);
