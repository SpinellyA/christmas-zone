using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.Info;

public sealed class SaveInfoValidator : Validator<SaveInfoRequest>
{
    public SaveInfoValidator()
    {
        RuleFor(request => request.Sections).NotNull().Must(sections => sections is null || sections.Count <= 20)
            .WithMessage("Keep it to 20 topics.");
        RuleForEach(request => request.Sections).ChildRules(section =>
        {
            section.RuleFor(item => item.Title).NotEmpty().WithMessage("Every topic needs a title.")
                .MaximumLength(80).WithMessage("Keep topic titles under 80 characters.");
            section.RuleFor(item => item.Headline).MaximumLength(120).WithMessage("Keep headlines under 120 characters.");
            section.RuleFor(item => item.Points).NotNull().Must(points => points is null || points.Count <= 30)
                .WithMessage("Keep it to 30 points per topic.");
            section.RuleForEach(item => item.Points).NotEmpty().MaximumLength(500)
                .WithMessage("Keep each point under 500 characters.");
        });

        RuleFor(request => request.Faq).NotNull().Must(faq => faq is null || faq.Count <= 50)
            .WithMessage("Keep it to 50 questions.");
        RuleForEach(request => request.Faq).ChildRules(item =>
        {
            item.RuleFor(faq => faq.Question).NotEmpty().WithMessage("Every question needs its text.")
                .MaximumLength(200).WithMessage("Keep questions under 200 characters.");
            item.RuleFor(faq => faq.Answer).NotEmpty().WithMessage("Every question needs an answer.")
                .MaximumLength(1000).WithMessage("Keep answers under 1,000 characters.");
        });
    }
}