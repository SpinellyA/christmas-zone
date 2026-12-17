namespace TheChristmasZone.Api.Features.Playlist;

/// <summary>The body of <c>POST /api/songs</c>. Who asked comes from the session token.</summary>
public sealed record RequestSongRequest(string Title, string Artist, bool IsAnonymous = false);
