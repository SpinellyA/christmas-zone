using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Playlist;

/// <summary>One friend's heart on one song. The key (song, friend) means one vote per person per song.</summary>
[PrimaryKey(nameof(SongRequestId), nameof(ParticipantId))]
public class SongVote
{
    public Guid SongRequestId { get; set; }
    public SongRequest SongRequest { get; set; } = null!;
    public int ParticipantId { get; set; }
    public Participant Participant { get; set; } = null!;
}
