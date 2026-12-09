using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.Results;
using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Tests.TestData;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>The test party shaped the way the leaderboard calculator takes it, without a database.</summary>
public static class SeedTestData
{
    /// <summary>The twelve joined test friends, Host first (the order the leaderboard gets them in).</summary>
    public static List<ParticipantResponse> Everyone() =>
        TestFriends.CreateJoined(new CodeHasher()).Select(participant => ParticipantResponse.From(participant, TestLocations.Blur)).ToList();

    public static List<PodiumPlaceResponse> SeedPlacements()
    {
        var participantsBySlug = TestFriends.CreateJoined(new CodeHasher()).ToDictionary(participant => participant.Slug);
        var eventsBySlug = TestEvents.Create().ToDictionary(partyEvent => partyEvent.Slug);

        return TestGameResults.Create(eventsBySlug, participantsBySlug, addedAt: DateTimeOffset.UtcNow)
            .SelectMany(result => result.Placements)
            .Select(placement => new PodiumPlaceResponse(
                placement.Place,
                placement.Members.Select(member => member.Participant.Slug).ToList(),
                placement.TeamName))
            .ToList();
    }
}
