using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.Potluck;

/// <summary>A real category, a label up to 60 characters, and a price in range.</summary>
public sealed class SeatValidator : Validator<SeatRequest>
{
    public const string NeedsLabel = "Say what it is first.";

    public SeatValidator()
    {
        RuleFor(request => request.Category)
            .Must(category => PotluckCategories.All.Contains(category)).WithMessage(PotluckCategories.PickOne);
        RuleFor(request => request.Label)
            .Must(label => !string.IsNullOrWhiteSpace(label)).WithMessage(NeedsLabel)
            .MaximumLength(60).WithMessage("Keep it under 60 characters.");
        RuleFor(request => request.Price)
            .Must(PotluckPrices.IsValid).WithMessage(PotluckPrices.OutOfRange);
    }
}
