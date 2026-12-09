namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// <c>PUT /api/admin/invites/{slug}</c> (multipart/form-data): whose invite (from the route), the tag and full name to
/// keep or change, and optionally a new photo and colour. Leave <see cref="Photo"/> or <see cref="Color"/> out to keep
/// the current one.
/// </summary>
public sealed record EditInviteRequest : IInviteForm
{
    public string Slug { get; init; } = "";
    public string? Tag { get; init; }
    public string? FullName { get; init; }
    public IFormFile? Photo { get; init; }
    public string? Color { get; init; }
}
