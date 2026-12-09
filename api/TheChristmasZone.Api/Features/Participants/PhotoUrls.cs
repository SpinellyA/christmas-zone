namespace TheChristmasZone.Api.Features.Participants;

/// <summary>
/// The address of a participant's photo: <c>/api/participants/{slug}/photo?v={hash}</c>. The <c>v</c> part changes
/// whenever the photo does, so browsers can cache each address forever (see <c>GetParticipantPhotoEndpoint</c>).
/// </summary>
public static class PhotoUrls
{
    public const string PathStart = "/api/participants/";
    public const string VersionPart = "/photo?v=";

    public static string For(string slug, string hash) => PathStart + slug + VersionPart + hash;
}
