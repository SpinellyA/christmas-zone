namespace TheChristmasZone.Api.Features.Participants;

/// <summary>
/// <c>/api/participants/{slug}/photo?v={hash}</c>: whose photo (from the route), and optionally which version the page
/// expects (from the query string).
/// </summary>
public sealed record GetParticipantPhotoRequest
{
    public string Slug { get; init; } = "";
    public string? V { get; init; }
}
