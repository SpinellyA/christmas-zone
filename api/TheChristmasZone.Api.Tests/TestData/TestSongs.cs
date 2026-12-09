using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.Playlist;
using TheChristmasZone.Api.Shared.Time;

namespace TheChristmasZone.Api.Tests.TestData;

/// <summary>Three test song requests (the old mock seed): "Deck the Halls" has the most hearts, "Silent Night" is played.</summary>
public static class TestSongs
{
    public static List<SongRequest> Create(IReadOnlyDictionary<string, Participant> participantsBySlug)
    {
        SongRequest Song(string title, string requesterSlug, string[] voterSlugs, bool isPlayed, int day) => new()
        {
            Id = Guid.NewGuid(),
            Title = title,
            Artist = "Traditional",
            RequestedBy = participantsBySlug[requesterSlug],
            RequestedAt = ManilaTime.At(2026, 11, day, 12, 0),
            IsPlayed = isPlayed,
            Votes = voterSlugs
                .Select(slug => new SongVote { Participant = participantsBySlug[slug] })
                .ToList()
        };

        return
        [
            Song("Deck the Halls", "tala", ["tala", "bea", "sam", "toni"], isPlayed: false, day: 20),
            Song("Jingle Bells", "dex", ["dex", "faye"], isPlayed: false, day: 21),
            Song("Silent Night", "andi", ["andi"], isPlayed: true, day: 22)
        ];
    }
}
