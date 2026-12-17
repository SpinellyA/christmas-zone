using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.Activities;

/// <summary>The same rules as the form: a title (up to 80 characters) and optional details (up to 300).</summary>
public sealed class SuggestActivityValidator : Validator<SuggestActivityRequest>
{
    public SuggestActivityValidator()
    {
        RuleFor(request => request.Title)
            .Must(title => !string.IsNullOrWhiteSpace(title)).WithMessage("Give your idea a name.")
            .MaximumLength(80).WithMessage("Keep the name under 80 characters.");
        RuleFor(request => request.Kind).IsInEnum();
        RuleFor(request => request.Details)
            .MaximumLength(300).WithMessage("Keep the details under 300 characters.");
    }
}
