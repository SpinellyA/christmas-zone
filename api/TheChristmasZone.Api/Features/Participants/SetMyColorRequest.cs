namespace TheChristmasZone.Api.Features.Participants;

/// <summary><c>PUT /api/my/profile/color</c>: <c>{ "color": "#4c9bff" }</c>.</summary>
public sealed record SetMyColorRequest
{
    public string? Color { get; init; }
}
