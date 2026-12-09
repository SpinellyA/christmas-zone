using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>
/// The shape of the event form, before anything is looked up. What depends on the party and the guest list (the start
/// inside the party, teams, the host) is checked by <see cref="EventRules"/>.
/// </summary>
public sealed class EventValidator : Validator<EventRequest>
{
    public const string NeedsTitle = "Give the event a title.";
    public const string NeedsType = "Pick what kind of event it is.";
    public const string NeedsStart = "Pick when it starts.";

    public EventValidator()
    {
        RuleFor(request => request.Title)
            .Must(title => !string.IsNullOrWhiteSpace(title)).WithMessage(NeedsTitle)
            .MaximumLength(80).WithMessage("Keep the title under 80 characters.");
        RuleFor(request => request.Type).NotNull().WithMessage(NeedsType).IsInEnum().WithMessage(NeedsType);
        RuleFor(request => request.StartsAt).NotNull().WithMessage(NeedsStart);
        RuleFor(request => request.DurationMinutes)
            .InclusiveBetween(1, EventTimes.MaxDurationMinutes)
            .When(request => request.DurationMinutes is not null)
            .WithMessage($"An event lasts between 1 and {EventTimes.MaxDurationMinutes} minutes.");
        RuleFor(request => request.Where).MaximumLength(80).WithMessage("Keep \"where\" under 80 characters.");
        RuleFor(request => request.HostSlug).MaximumLength(40);
        RuleFor(request => request.Agenda).MaximumLength(2000).WithMessage("Keep the agenda under 2,000 characters.");
        RuleFor(request => request.WhatToBring).MaximumLength(200).WithMessage("Keep \"what to bring\" under 200 characters.");
        RuleFor(request => request.Format).IsInEnum().When(request => request.Format is not null)
            .WithMessage("Pick Solo, Pairs, Teams or Everyone.");
        RuleFor(request => request.Scoring).IsInEnum().When(request => request.Scoring is not null)
            .WithMessage("Pick None, Podium or Tournament.");

        RuleFor(request => request.Rules)
            .Must(rules => rules is null || rules.Count <= 20).WithMessage("Up to 20 rules.");
        RuleForEach(request => request.Rules)
            .Must(rule => !string.IsNullOrWhiteSpace(rule)).WithMessage("A rule can't be empty.")
            .MaximumLength(200).WithMessage("Keep each rule under 200 characters.");

        RuleFor(request => request.Teams)
            .Must(teams => teams is null || teams.Count <= 12).WithMessage("Up to 12 teams.");
        RuleForEach(request => request.Teams).ChildRules(team =>
        {
            team.RuleFor(t => t.Name)
                .Must(name => !string.IsNullOrWhiteSpace(name)).WithMessage("Give every team a name.")
                .MaximumLength(40).WithMessage("Keep team names under 40 characters.");
            team.RuleFor(t => t.MemberSlugs)
                .NotNull().WithMessage("A team needs its members.")
                .Must(members => members is null || members.Count <= 20).WithMessage("Up to 20 people per team.");
        });
    }
}
