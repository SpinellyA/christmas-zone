using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Playlist;

/// <summary>A requested song. Titles and artists only; no lyrics anywhere.</summary>
public class SongRequest
{
    public Guid Id { get; set; }
    public required string Title { get; set; }
    public required string Artist { get; set; }

    public int RequestedById { get; set; }
    public Participant RequestedBy { get; set; } = null!;

    /// <summary>They asked to stay unnamed: nobody is told who requested it, not even the Host.</summary>
    public bool IsAnonymous { get; set; }

    /// <summary>When it was asked for (server clock). Breaks ties between songs with the same votes.</summary>
    public DateTimeOffset RequestedAt { get; set; }

    /// <summary>Set by the Host once it's been played.</summary>
    public bool IsPlayed { get; set; }

    public List<SongVote> Votes { get; set; } = [];
}
