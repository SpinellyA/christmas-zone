namespace TheChristmasZone.Api.Features.SignIn;

/// <summary>
/// How a <see cref="CodeSignIn"/> went: signed in (<see cref="Session"/>), locked out for a while
/// (<see cref="RetryAfter"/>), or neither, which means a wrong code or an unknown tag.
/// </summary>
public sealed record CodeSignInResult(SessionResponse? Session, TimeSpan? RetryAfter)
{
    public static readonly CodeSignInResult WrongCode = new(null, null);

    public static CodeSignInResult SignedIn(SessionResponse session) => new(session, null);
    public static CodeSignInResult LockedOut(TimeSpan wait) => new(null, wait);
}
