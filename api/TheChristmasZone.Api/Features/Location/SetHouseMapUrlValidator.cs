using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.Location;

public sealed class SetHouseMapUrlValidator : Validator<SetHouseMapUrlRequest>
{
    public SetHouseMapUrlValidator()
    {
        RuleFor(request => request.HouseMapUrl)
            .MaximumLength(2000).WithMessage("That link is too long.")
            .Must(IsWebLink).WithMessage("Paste a full link that starts with https://.");
    }

    /// <summary>Blank is fine (it removes the link). Only https, so the page never renders a script link.</summary>
    private static bool IsWebLink(string? url) =>
        string.IsNullOrWhiteSpace(url)
        || (Uri.TryCreate(url.Trim(), UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps);
}