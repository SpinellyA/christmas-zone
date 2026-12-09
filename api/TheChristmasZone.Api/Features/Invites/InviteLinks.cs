namespace TheChristmasZone.Api.Features.Invites;

/// <summary>
/// The web app's page for a personal invite link: <c>/invite/{token}</c>. The API answers this path (not a full URL),
/// and the web app puts its own address in front when the Host copies it.
/// </summary>
public static class InviteLinks
{
    public const string PathStart = "/invite/";

    public static string PathFor(string token) => PathStart + token;
}
