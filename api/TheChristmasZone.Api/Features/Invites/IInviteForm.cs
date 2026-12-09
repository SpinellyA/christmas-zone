namespace TheChristmasZone.Api.Features.Invites;

/// <summary>The fields the Host fills in to create or edit an invite (sent as multipart/form-data).</summary>
public interface IInviteForm
{
    string? Tag { get; }
    string? FullName { get; }

    /// <summary>A JPEG, PNG or WebP of up to 8 MB. Optional.</summary>
    IFormFile? Photo { get; }

    /// <summary>
    /// Their glow colour, <c>#rrggbb</c>. Optional: left out on a new invite, they get a palette colour; left out on an
    /// edit, they keep theirs. A colour too dark to glow on black is brightened (see <c>GlowColor</c>).
    /// </summary>
    string? Color { get; }
}
