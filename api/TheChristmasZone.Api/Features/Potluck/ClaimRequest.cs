namespace TheChristmasZone.Api.Features.Potluck;

/// <summary>
/// <c>POST</c> (claim) and <c>PUT</c> (change your claim) <c>/api/potluck/seats/{id}/claim</c>.
/// </summary>
/// <remarks>
/// <see cref="Waive"/>: you cover it yourself, so it's left out of The Tab. <see cref="Price"/>: the real cost, if it
/// differs from the seat's price; leave it out (null) to keep the seat's price.
/// </remarks>
public sealed record ClaimRequest
{
    public Guid Id { get; init; }
    public bool Waive { get; init; }
    public int? Price { get; init; }
}
