using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.Brackets;

/// <summary>Between 2 and 64 people, each once.</summary>
public sealed class SetEntrantsValidator : Validator<SetEntrantsRequest>
{
    public static readonly string WrongCount =
        $"A bracket needs between {SingleEliminationBracket.MinimumEntrants} and {SingleEliminationBracket.MaximumEntrants} people.";

    public const string Twice = "Someone is in the bracket twice.";

    public SetEntrantsValidator()
    {
        RuleFor(request => request.ParticipantSlugs)
            .Cascade(CascadeMode.Stop)
            .NotNull().WithMessage(WrongCount)
            .Must(slugs => slugs.Count is >= SingleEliminationBracket.MinimumEntrants and <= SingleEliminationBracket.MaximumEntrants)
            .WithMessage(WrongCount)
            .Must(slugs => slugs.All(slug => !string.IsNullOrWhiteSpace(slug))).WithMessage(WrongCount)
            .Must(slugs => slugs.Select(slug => slug.Trim().ToLowerInvariant()).Distinct().Count() == slugs.Count)
            .WithMessage(Twice);
    }
}
