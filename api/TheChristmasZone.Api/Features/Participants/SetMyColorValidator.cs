using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.Participants;

/// <summary>Only <c>#rrggbb</c>. Dark colours aren't refused here: the endpoint brightens them.</summary>
public sealed class SetMyColorValidator : Validator<SetMyColorRequest>
{
    public SetMyColorValidator()
    {
        RuleFor(request => request.Color).Must(GlowColor.IsHex).WithMessage(GlowColor.WrongShape);
    }
}
