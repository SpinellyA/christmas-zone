using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.Photos;

namespace TheChristmasZone.Api.Features.Invites;

/// <summary>Reads an uploaded photo and runs it through <see cref="PhotoProcessor"/>.</summary>
public static class InvitePhotos
{
    public static async Task<PhotoProcessingResult> ProcessAsync(IFormFile upload, CancellationToken ct)
    {
        // The validator has already refused anything over the limit, so this fits in memory comfortably.
        using var buffer = new MemoryStream((int)Math.Min(upload.Length, PhotoProcessor.MaxUploadBytes));
        await upload.CopyToAsync(buffer, ct);
        return PhotoProcessor.Process(buffer.ToArray());
    }

    /// <summary>Puts a processed photo on a participant, replacing the one they had.</summary>
    public static void Apply(Participant participant, ProcessedPhoto photo)
    {
        participant.Photo ??= new ParticipantPhoto { Bytes = [], ContentType = "", Hash = "" };
        participant.Photo.Bytes = photo.Bytes;
        participant.Photo.ContentType = photo.ContentType;
        participant.Photo.Hash = photo.Hash;
    }
}
