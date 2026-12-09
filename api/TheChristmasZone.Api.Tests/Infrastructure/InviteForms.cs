using System.Net.Http.Headers;

namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>The multipart/form-data the Admin page sends to create or edit an invite.</summary>
public static class InviteForms
{
    public static MultipartFormDataContent Of(
        string? tag,
        string? fullName,
        byte[]? photo = null,
        string photoType = "image/png",
        string? color = null)
    {
        var form = new MultipartFormDataContent();
        if (tag is not null)
        {
            form.Add(new StringContent(tag), "tag");
        }

        if (fullName is not null)
        {
            form.Add(new StringContent(fullName), "fullName");
        }

        if (photo is not null)
        {
            var file = new ByteArrayContent(photo);
            file.Headers.ContentType = new MediaTypeHeaderValue(photoType);
            form.Add(file, "photo", "photo.png");
        }

        if (color is not null)
        {
            form.Add(new StringContent(color), "color");
        }

        return form;
    }

    /// <summary><c>POST /api/admin/invites</c> as the given (Host) client.</summary>
    public static Task<HttpResponseMessage> CreateAsync(
        HttpClient host, string tag, string fullName, byte[]? photo = null, string? color = null) =>
        host.PostAsync("/api/admin/invites", Of(tag, fullName, photo, color: color));
}
