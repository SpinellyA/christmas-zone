using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>Exactly one of the three body shapes, and a pin inside Metro Cebu (<see cref="MetroCebuBounds"/>).</summary>
public sealed class SetLocationValidator : Validator<SetLocationRequest>
{
    public const string WrongShape =
        "Send exactly one of: { \"lat\": ..., \"lng\": ... } to drop a pin, { \"livesAtHouse\": true }, or { \"clear\": true }.";

    public SetLocationValidator()
    {
        RuleFor(request => request)
            .Must(request => request.Kind() != LocationChangeKind.Unclear)
            .WithMessage(WrongShape)
            .OverridePropertyName("location");

        RuleFor(request => request)
            .Must(request => MetroCebuBounds.Contains(request.Lat!.Value, request.Lng!.Value))
            .When(request => request.Kind() == LocationChangeKind.Pin)
            .WithMessage(MetroCebuBounds.OutsideMessage)
            .OverridePropertyName("location");
    }
}
