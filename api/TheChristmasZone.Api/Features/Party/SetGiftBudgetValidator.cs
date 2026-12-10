using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.Party;

public sealed class SetGiftBudgetValidator : Validator<SetGiftBudgetRequest>
{
    public SetGiftBudgetValidator()
    {
        RuleFor(request => request.GiftBudget)
            .NotEmpty().WithMessage("Type a budget.")
            .MaximumLength(40).WithMessage("Keep the budget under 40 characters.");
    }
}