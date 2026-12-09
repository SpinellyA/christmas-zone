using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.Party;

public sealed class SetPartyDatesValidator : Validator<SetPartyDatesRequest>
{
    public SetPartyDatesValidator()
    {
        RuleFor(request => request.StartsAt).NotEqual(default(DateTimeOffset)).WithMessage("Pick when the party starts.");
        RuleFor(request => request)
            .Must(request => PartyDateRules.ProblemWith(request.StartsAt, request.EndsAt) is null)
            .WithMessage(request => PartyDateRules.ProblemWith(request.StartsAt, request.EndsAt) ?? "")
            .OverridePropertyName("endsAt");
    }
}
