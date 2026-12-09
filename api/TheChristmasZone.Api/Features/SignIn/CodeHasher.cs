using Microsoft.AspNetCore.Identity;

namespace TheChristmasZone.Api.Features.SignIn;

/// <summary>
/// Turns a 6-digit invite code into a one-way hash for the database, and checks a typed code against that hash.
/// It uses ASP.NET Core's <see cref="PasswordHasher{TUser}"/> (PBKDF2 with a random salt per hash).
/// (This was the PinHasher of the old 4-digit PINs, reused for the longer codes.)
///
/// A 6-digit code has a million possible values, so the hash mainly stops codes being read straight out of the
/// database; guessing online is stopped by <see cref="SignInLockout"/> and the rate limits.
/// </summary>
public sealed class CodeHasher
{
    public const int CodeLength = 6;

    // The hasher's "user" argument is unused by the default implementation, so this class passes itself.
    private readonly PasswordHasher<CodeHasher> _hasher = new();

    /// <summary>
    /// A hash of a code nobody has, checked when the tag is unknown, so a wrong tag takes as long to answer as a
    /// wrong code and the timing doesn't reveal which tags exist.
    /// </summary>
    private readonly string _decoyHash;

    public CodeHasher()
    {
        _decoyHash = Hash("000000");
    }

    /// <summary>True for exactly six digits, 0-9.</summary>
    public static bool IsWellFormed(string? code) =>
        code is { Length: CodeLength } && code.All(char.IsAsciiDigit);

    public string Hash(string code)
    {
        if (!IsWellFormed(code))
        {
            throw new ArgumentException("An invite code is exactly six digits.", nameof(code));
        }

        return _hasher.HashPassword(this, code);
    }

    /// <summary>
    /// True when <paramref name="code"/> matches <paramref name="codeHash"/>. A missing hash (no such participant)
    /// never matches, but still does the same amount of work.
    /// </summary>
    public bool Verify(string? codeHash, string? code)
    {
        var typedCode = IsWellFormed(code) ? code! : "";
        var result = _hasher.VerifyHashedPassword(this, codeHash ?? _decoyHash, typedCode);

        return codeHash is not null && IsWellFormed(code) && result != PasswordVerificationResult.Failed;
    }
}
