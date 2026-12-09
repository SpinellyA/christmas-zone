using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>The same limits as the wishlist form: a title up to 80 characters, a note up to 120, a price hint up to 20.</summary>
public sealed class WishlistItemValidator : Validator<WishlistItemRequest>
{
    public WishlistItemValidator()
    {
        RuleFor(request => request.Title)
            .Must(title => !string.IsNullOrWhiteSpace(title)).WithMessage("Say what you'd like first.")
            .MaximumLength(80).WithMessage("Keep it under 80 characters.");
        RuleFor(request => request.Note).MaximumLength(120).WithMessage("Keep the note under 120 characters.");
        RuleFor(request => request.PriceHint).MaximumLength(20).WithMessage("Keep the price hint under 20 characters.");
    }
}
