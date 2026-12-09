namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// The form of <c>POST /api/admin/invites</c> (multipart/form-data): <c>tag</c>, <c>fullName</c>, and optionally a
/// <c>photo</c> file and a <c>color</c>.
/// </summary>
public sealed record CreateInviteRequest : IInviteForm
{
    public string? Tag { get; init; }
    public string? FullName { get; init; }
    public IFormFile? Photo { get; init; }
    public string? Color { get; init; }
}
