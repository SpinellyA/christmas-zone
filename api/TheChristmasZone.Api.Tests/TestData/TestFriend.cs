namespace TheChristmasZone.Api.Tests.TestData;

/// <summary>One made-up person on the test guest list.</summary>
/// <param name="Tag">Their gamer tag, which they sign in with ("Mika").</param>
/// <param name="FullName">Their full name ("Mock Mika").</param>
/// <param name="InviteToken">Their personal invite link's token ("mika-elf"), fixed so tests can use it.</param>
public sealed record TestFriend(string Tag, string FullName, string InviteToken)
{
    /// <summary>The slug the API gives this tag: the tag in lower case ("mika").</summary>
    public string Slug => Tag.ToLowerInvariant();
}
