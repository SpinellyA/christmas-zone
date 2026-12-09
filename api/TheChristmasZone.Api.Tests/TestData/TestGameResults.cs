using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.Party;
using TheChristmasZone.Api.Features.Results;

namespace TheChristmasZone.Api.Tests.TestData;

/// <summary>
/// Four test games already played (the old mock seed's "mid-party" snapshot). On the night they'd be recorded between
/// 8:52 and 9:47 PM; added before the party, each is stamped with the time it was added instead (see
/// <see cref="RecordedAtFor"/>), the way a real result can never be recorded in the future.
/// </summary>
public static class TestGameResults
{
    /// <param name="addedAt">When the test data is added (now).</param>
    public static List<EventResult> Create(
        IReadOnlyDictionary<string, PartyEvent> eventsBySlug,
        IReadOnlyDictionary<string, Participant> participantsBySlug,
        DateTimeOffset addedAt)
    {
        EventResult Result(string eventSlug, int hour, int minute, params (int Place, string[] Slugs, string? TeamName)[] podium) => new()
        {
            Event = eventsBySlug[eventSlug],
            RecordedAt = RecordedAtFor(PartyNight.At(hour, minute), addedAt),
            Placements = podium
                .Select(step => new PodiumPlace
                {
                    Place = step.Place,
                    TeamName = step.TeamName,
                    Members = step.Slugs
                        .Select((slug, index) => new PodiumPlaceMember
                        {
                            Participant = participantsBySlug[slug],
                            Position = index + 1
                        })
                        .ToList()
                })
                .ToList()
        };

        (int, string[], string?) Solo(int place, string slug) => (place, [slug], null);
        (int, string[], string?) TeamPlace(int place, TestTeam team) => (place, [.. team.MemberSlugs], team.Name);

        return
        [
            Result("ice-breaker-bingo", 21, 47, Solo(1, "faye"), Solo(2, "sam"), Solo(3, "mika")),
            Result("snowball-toss", 20, 52, Solo(1, "sam"), Solo(2, "toni"), Solo(3, "bea")),
            Result("frozen-charades", 21, 22,
                TeamPlace(1, TestTeam.Icicle),
                TeamPlace(2, TestTeam.Sleet),
                TeamPlace(3, TestTeam.Slush)),
            Result("name-that-carol", 21, 47, Solo(1, "pia"), Solo(2, "dex"), Solo(3, "andi"))
        ];
    }

    /// <summary>The time on the night, or the time it was added if the night hasn't happened yet: whichever is earlier.</summary>
    public static DateTimeOffset RecordedAtFor(DateTimeOffset onTheNight, DateTimeOffset addedAt) =>
        onTheNight < addedAt ? onTheNight : addedAt;
}
