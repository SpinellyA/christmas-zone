namespace TheChristmasZone.Api.Features.Tab;

/// <summary><c>PUT /api/admin/tab/{slug}</c>: whether this friend has paid (or been paid back).</summary>
public sealed record SetPaidRequest
{
    public string Slug { get; init; } = "";
    public bool Paid { get; init; }
}
