using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.Party;
using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Features.SignIn;

namespace TheChristmasZone.Api.Tests.TestData;

/// <summary>
/// Fills the test database with a party in full swing, on top of what the API seeds itself (the party, its program and
/// so on) and the Host it makes from the settings (Andi): eleven more joined friends and Nova (invited only), six
/// test games (<see cref="TestEvents"/>) with Frozen Charades' teams and four recorded results, six posts, a Secret
/// Santa draw, wishlists, a potluck table with prices (<see cref="TestPotluck"/>), three song requests, award winners,
/// and a few home locations (<see cref="TestLocations"/>). This used to be the API's own mock seed; now only the tests use it.
/// </summary>
public static class TestParty
{
    public static async Task AddAsync(PartyDbContext db, CodeHasher codes)
    {
        db.Participants.AddRange(TestFriends.Guests.Select(guest => TestFriends.ToParticipant(guest, codes)));
        db.Participants.Add(TestFriends.ToParticipant(TestFriends.Nova, codes, hasJoined: false));
        db.PartyEvents.AddRange(TestEvents.Create());
        await db.SaveChangesAsync();

        var participantsBySlug = await db.Participants.ToDictionaryAsync(person => person.Slug);
        // The Host's link is random when the API makes it; a fixed one is easier to test with.
        participantsBySlug[TestFriends.Andi.Slug].InviteToken = TestFriends.Andi.InviteToken;
        var eventsBySlug = await db.PartyEvents.Include(partyEvent => partyEvent.Teams).ToDictionaryAsync(partyEvent => partyEvent.Slug);

        TestLocations.ApplyTo(participantsBySlug);
        AddCharadesTeams(eventsBySlug["frozen-charades"], participantsBySlug);
        db.EventResults.AddRange(TestGameResults.Create(eventsBySlug, participantsBySlug, addedAt: DateTimeOffset.UtcNow));
        db.Announcements.AddRange(TestAnnouncements.Create(participantsBySlug));
        db.SantaPairings.AddRange(TestSantaDraw.Create(participantsBySlug));
        db.WishlistItems.AddRange(TestWishlists.Create(participantsBySlug));
        db.SongRequests.AddRange(TestSongs.Create(participantsBySlug));
        db.PotluckSlots.AddRange(TestPotluck.Create(participantsBySlug));

        foreach (var award in await db.Awards.ToListAsync())
        {
            if (TestAwardWinners.ByAward.TryGetValue(award.Name, out var winner))
            {
                award.Description = winner.Description;
                award.Winner = participantsBySlug[winner.WinnerSlug];
            }
        }

        // The names are drawn, and the automatic draw and reveal count as dealt with, so the test party holds still.
        var party = await db.PartyDetails.SingleAsync();
        party.SecretSantaState = SecretSantaState.Drawn;
        party.AutoDrawHandledFor = party.SecretSantaDrawOn;
        party.AutoRevealHandledFor = await GiftExchangeTime.StartAsync(db, party.StartsAt, CancellationToken.None);

        await db.SaveChangesAsync();
    }

    private static void AddCharadesTeams(PartyEvent charades, IReadOnlyDictionary<string, Participant> participantsBySlug) =>
        charades.Teams.AddRange(TestTeam.CharadesTeams.Select((team, teamIndex) => new Team
        {
            Position = teamIndex + 1,
            Name = team.Name,
            Members = team.MemberSlugs
                .Select((slug, memberIndex) => new TeamMember
                {
                    Participant = participantsBySlug[slug],
                    Position = memberIndex + 1
                })
                .ToList()
        }));
}
