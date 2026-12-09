using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.Potluck;

public sealed class ClaimValidator : Validator<ClaimRequest>
{
    public ClaimValidator()
    {
        RuleFor(request => request.Price)
            .Must(price => price is null || PotluckPrices.IsValid(price.Value)).WithMessage(PotluckPrices.OutOfRange);
    }
}
