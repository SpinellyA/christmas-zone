using System.Security.Cryptography;
using TheChristmasZone.Api.Features.SignIn;

namespace TheChristmasZone.Api.Features.Invites;

/// <summary>Makes fresh invite codes and invite-link tokens from a cryptographic random source, so they can't be predicted.</summary>
public static class InviteSecrets
{
    /// <summary>Letters and digits that can't be mixed up when read aloud (no l/1, o/0).</summary>
    private const string LinkAlphabet = "abcdefghijkmnpqrstuvwxyz23456789";

    private const int LinkTokenLength = 16;

    /// <summary>A random 6-digit code, "000000" to "999999" (leading zeros count).</summary>
    public static string NewCode() =>
        RandomNumberGenerator.GetInt32(0, 1_000_000).ToString($"D{CodeHasher.CodeLength}");

    /// <summary>
    /// A new invite-link token like "7kq2m9xw4hnpe3ta": 16 random characters (80 bits), which is what makes the link
    /// secret. Unlike the old links it doesn't start with the slug, since the tag can be renamed.
    /// </summary>
    public static string NewLinkToken() => RandomNumberGenerator.GetString(LinkAlphabet, LinkTokenLength);
}
