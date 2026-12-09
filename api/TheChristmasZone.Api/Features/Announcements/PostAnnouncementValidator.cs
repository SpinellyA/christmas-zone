using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.Announcements;

/// <summary>The same limits as the Admin form: a tag, a title up to 80 characters and a message up to 280.</summary>
public sealed class PostAnnouncementValidator : Validator<PostAnnouncementRequest>
{
    public PostAnnouncementValidator()
    {
        RuleFor(request => request.Tag).IsInEnum().WithMessage("Pick a tag for the announcement.");
        RuleFor(request => request.Title)
            .Must(title => !string.IsNullOrWhiteSpace(title)).WithMessage("Add a title and a message first.")
            .MaximumLength(80).WithMessage("Keep the title under 80 characters.");
        RuleFor(request => request.Body)
            .Must(body => !string.IsNullOrWhiteSpace(body)).WithMessage("Add a title and a message first.")
            .MaximumLength(280).WithMessage("Keep the message under 280 characters.");
    }
}
