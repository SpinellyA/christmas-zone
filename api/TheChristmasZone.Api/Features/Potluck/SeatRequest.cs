namespace TheChristmasZone.Api.Features.Potluck;

/// <summary>
/// A seat as typed in: <c>POST /api/potluck/seats</c> (open one) and <c>PUT /api/admin/potluck/seats/{id}</c> (the Host
/// edits one; the id comes from the route).
/// </summary>
public sealed record SeatRequest
{
    public Guid Id { get; init; }
    public string Category { get; init; } = "";
    public string Label { get; init; } = "";

    /// <summary>Whole pesos, 0 or more.</summary>
    public int Price { get; init; }
}
