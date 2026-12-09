namespace TheChristmasZone.Api.Features.Photos;

/// <summary>What <see cref="PhotoProcessor"/> made of an upload: either the photo, or why it was refused (in plain words).</summary>
public sealed record PhotoProcessingResult(ProcessedPhoto? Photo, string? Problem)
{
    public static PhotoProcessingResult Done(ProcessedPhoto photo) => new(photo, null);
    public static PhotoProcessingResult Refused(string problem) => new(null, problem);
}
