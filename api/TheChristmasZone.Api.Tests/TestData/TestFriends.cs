using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.SignIn;

namespace TheChristmasZone.Api.Tests.TestData;

/// <summary>
/// The test guest list: the twelve placeholder friends the site was built with (these used to be the API's seed; the
/// real database now starts empty), plus Nova, who is invited but hasn't joined.
///
/// Andi is the Host. In the integration tests Andi is made by the API itself from the Host settings (see
/// <c>PartyApiFactory</c>), which also tests the Host bootstrap; everyone else is added by <see cref="TestParty"/>.
/// Everyone has the same test code, <see cref="Code"/>.
/// </summary>
public static class TestFriends
{
    /// <summary>Everyone's invite code in the tests. A test value for this app only.</summary>
    public const string Code = "432100";

    public static readonly TestFriend Andi = new("Andi", "Alpha Andi", "andi-north");

    /// <summary>Everyone after the Host, in invite order. All of them have joined.</summary>
    public static readonly TestFriend[] Guests =
    [
        new("Bea", "Beta Bea", "bea-glow"),
        new("Dana", "Demo Dana", "dana-tick"),
        new("Drew", "Draft Drew", "drew-crumb"),
        new("Faye", "Filler Faye", "faye-flash"),
        new("Mika", "Mock Mika", "mika-elf"),
        new("Pia", "Proxy Pia", "pia-aux"),
        new("Sam", "Sample Sam", "sam-dice"),
        new("Sky", "Stub Sky", "sky-tally"),
        new("Tala", "Temp Tala", "tala-cheer"),
        new("Toni", "Test Toni", "toni-tinsel"),
        new("Dex", "Dummy Dex", "dex-yeti")
    ];

    /// <summary>Invited, but she hasn't used her code: she shows on the guest list, and nowhere else.</summary>
    public static readonly TestFriend Nova = new("Nova", "Null Nova", "nova-wish");

    /// <summary>The twelve joined friends' slugs, Host first.</summary>
    public static IReadOnlyList<string> JoinedSlugs => [Andi.Slug, .. Guests.Select(guest => guest.Slug)];

    /// <summary>
    /// Their glow colour: the palette colours in the order the API hands them out (Andi first, then the guests, then
    /// Nova), as if each had been invited with no colour given.
    /// </summary>
    public static string ColorOf(TestFriend friend)
    {
        TestFriend[] everyone = [Andi, .. Guests, Nova];
        return GlowPalette.AssignmentOrder[Array.IndexOf(everyone, friend)];
    }

    /// <summary>A participant row for one of them, as the API would store it.</summary>
    public static Participant ToParticipant(TestFriend friend, CodeHasher codes, bool hasJoined = true, bool isHost = false)
    {
        var invitedAt = new DateTimeOffset(2026, 12, 1, 12, 0, 0, TimeSpan.Zero);
        return new Participant
        {
            Slug = friend.Slug,
            Tag = friend.Tag,
            TagKey = TagRules.KeyOf(friend.Tag),
            FullName = friend.FullName,
            Color = ColorOf(friend),
            InviteToken = friend.InviteToken,
            CodeHash = codes.Hash(Code),
            InvitedAt = invitedAt,
            Status = hasJoined ? ParticipantStatus.Joined : ParticipantStatus.Invited,
            JoinedAt = hasJoined ? invitedAt.AddHours(1) : null,
            IsHost = isHost
        };
    }

    /// <summary>The twelve joined friends as in-memory rows (Host first), for tests that don't use a database.</summary>
    public static List<Participant> CreateJoined(CodeHasher codes) =>
        [ToParticipant(Andi, codes, isHost: true), .. Guests.Select(guest => ToParticipant(guest, codes))];
}
