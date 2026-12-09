namespace TheChristmasZone.Api.Features.Playlist;

/// <summary>The rules for hearts on the song queue.</summary>
public static class SongVoteRules
{
    public const string AlreadyPlayedMessage = "That one's already been played. Heart something still in the queue.";

    /// <summary>Votes only move on songs still waiting to be played; a played song's count is final.</summary>
    public static bool CanChangeVote(bool isPlayed) => !isPlayed;

    /// <summary>One vote per person per song: voting again changes nothing.</summary>
    public static bool ShouldAddVote(IEnumerable<string> voterSlugs, string voterSlug) => !voterSlugs.Contains(voterSlug);

    /// <summary>Taking back a vote you never gave changes nothing either.</summary>
    public static bool ShouldRemoveVote(IEnumerable<string> voterSlugs, string voterSlug) => voterSlugs.Contains(voterSlug);
}
