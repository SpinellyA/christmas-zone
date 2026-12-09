using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.SecretSanta;

public sealed class SetSecretSantaStateValidator : Validator<SetSecretSantaStateRequest>
{
    public SetSecretSantaStateValidator()
    {
        RuleFor(request => request.State).IsInEnum().WithMessage("Pick Not drawn, Drawn or Revealed.");
    }
}
