using FastEndpoints;
using FluentValidation;

namespace TheChristmasZone.Api.Features.Playlist;

/// <summary>The same rules as the request form: a title (up to 80 characters) and an artist (up to 60).</summary>
public sealed class RequestSongValidator : Validator<RequestSongRequest>
{
    public RequestSongValidator()
    {
        RuleFor(request => request.Title)
            .Must(title => !string.IsNullOrWhiteSpace(title)).WithMessage("Add the song's title and artist.")
            .MaximumLength(80).WithMessage("Keep the title under 80 characters.");
        RuleFor(request => request.Artist)
            .Must(artist => !string.IsNullOrWhiteSpace(artist)).WithMessage("Add the song's title and artist.")
            .MaximumLength(60).WithMessage("Keep the artist under 60 characters.");
    }
}
