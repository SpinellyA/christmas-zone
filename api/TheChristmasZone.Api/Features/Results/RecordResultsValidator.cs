using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.Results;

/// <summary>
/// The shape of a podium, before anything is looked up: exactly 1st, 2nd and 3rd, each with someone on it.
/// What depends on the event (team names, pairs, the guest list) is checked by <see cref="ResultRules"/>.
/// </summary>
public sealed class RecordResultsValidator : Validator<RecordResultsRequest>
{
    public const string FillInEveryPlace = "Fill in 1st, 2nd and 3rd before saving.";

    public RecordResultsValidator()
    {
        RuleFor(request => request.Placements)
            .Cascade(CascadeMode.Stop)
            .NotNull()
            .Must(placements => placements.All(placement => placement is not null)
                && placements.Select(placement => placement.Place).Order().SequenceEqual([1, 2, 3]))
            .WithMessage(FillInEveryPlace);

        RuleForEach(request => request.Placements).ChildRules(placement =>
        {
            placement.RuleFor(place => place.ParticipantSlugs)
                .NotEmpty()
                .WithMessage(FillInEveryPlace);
            placement.RuleForEach(place => place.ParticipantSlugs)
                .NotEmpty()
                .WithMessage(FillInEveryPlace);
            placement.RuleFor(place => place.TeamName)
                .MaximumLength(60);
        });
    }
}
