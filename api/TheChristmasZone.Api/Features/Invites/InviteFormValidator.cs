using FastEndpoints;
using FluentValidation;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.Photos;

namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// The checks that need nothing from the database, shared by creating and editing an invite. Whether the tag is free
/// and whether the photo really is a photo are checked by the endpoints.
/// </summary>
public abstract class InviteFormValidator<TForm> : Validator<TForm> where TForm : IInviteForm
{
    public const int MaxFullNameLength = 60;
    public const string FullNameNeeded = "Fill in their full name (up to 60 characters).";

    protected InviteFormValidator()
    {
        RuleFor(form => TagRules.Normalize(form.Tag))
            .Must(TagRules.IsValid)
            .WithMessage(TagRules.WrongShape)
            .OverridePropertyName("tag");

        RuleFor(form => (form.FullName ?? "").Trim())
            .Must(name => name.Length is > 0 and <= MaxFullNameLength)
            .WithMessage(FullNameNeeded)
            .OverridePropertyName("fullName");

        RuleFor(form => form.Photo!.Length)
            .LessThanOrEqualTo(PhotoProcessor.MaxUploadBytes)
            .WithMessage(PhotoProcessor.TooBig)
            .OverridePropertyName("photo")
            .When(form => form.Photo is not null);

        RuleFor(form => form.Color)
            .Must(GlowColor.IsHex)
            .WithMessage(GlowColor.WrongShape)
            .OverridePropertyName("color")
            .When(form => !string.IsNullOrWhiteSpace(form.Color));
    }
}
