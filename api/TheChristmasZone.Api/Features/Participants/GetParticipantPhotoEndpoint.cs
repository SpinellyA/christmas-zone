using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using Microsoft.Net.Http.Headers;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Participants;

/// <summary>
/// <c>GET /api/participants/{slug}/photo</c> (public): someone's profile photo, as stored (a small WebP square).
/// Photos are public because the guest list is. 404 when there's no such person or they have no photo.
///
/// Caching: the guest list links to <c>?v={hash}</c>. When that matches the current photo, browsers may keep it for a
/// year (a new photo gets a new <c>v</c>). Without it, or with an old one, they must check back each time; the ETag
/// makes that check a cheap 304.
/// </summary>
public sealed class GetParticipantPhotoEndpoint(PartyDbContext db) : Endpoint<GetParticipantPhotoRequest>
{
    private const string CacheForever = "public, max-age=31536000, immutable";
    private const string CheckEveryTime = "public, no-cache";

    public override void Configure()
    {
        Get("/api/participants/{slug}/photo");
        AllowAnonymous();
    }

    public override async Task HandleAsync(GetParticipantPhotoRequest request, CancellationToken ct)
    {
        var slug = request.Slug.ToLowerInvariant();
        var photo = await db.Participants
            .Where(person => person.Slug == slug && person.Photo != null)
            .Select(person => person.Photo)
            .FirstOrDefaultAsync(ct);

        if (photo is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var headers = HttpContext.Response.Headers;
        var etag = $"\"{photo.Hash}\"";
        headers.ETag = etag;
        headers.CacheControl = request.V == photo.Hash ? CacheForever : CheckEveryTime;
        headers.XContentTypeOptions = "nosniff";

        if (HttpContext.Request.Headers[HeaderNames.IfNoneMatch] == etag)
        {
            await Send.StatusCodeAsync(StatusCodes.Status304NotModified, ct);
            return;
        }

        await Send.BytesAsync(photo.Bytes, contentType: photo.ContentType, cancellation: ct);
    }
}
