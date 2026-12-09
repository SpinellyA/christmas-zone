using TheChristmasZone.Api.Features.Awards;
using TheChristmasZone.Api.Features.Party;
using TheChristmasZone.Api.Features.Playlist;
using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Shared.Time;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>The small time and voting rules behind the personal writes.</summary>
public sealed class PartyRulesTests
{
    private static readonly DateTimeOffset RevealAt = PartyNight.At(23, 30);

    [Fact]
    public void Wishlists_can_change_until_the_names_are_drawn()
    {
        Assert.False(WishlistLock.IsLocked(SecretSantaState.NotDrawn));
        Assert.True(WishlistLock.IsLocked(SecretSantaState.Drawn));
        Assert.True(WishlistLock.IsLocked(SecretSantaState.Revealed));
    }

    [Fact]
    public void Awards_stay_sealed_until_half_past_eleven_on_the_night()
    {
        Assert.Equal(new DateTimeOffset(2026, 12, 26, 15, 30, 0, TimeSpan.Zero), RevealAt);
        Assert.True(AwardSeal.IsSealed(RevealAt.AddSeconds(-1), RevealAt));
        Assert.False(AwardSeal.IsSealed(RevealAt, RevealAt));
        Assert.False(AwardSeal.IsSealed(PartyNight.At(1, 0), RevealAt));
    }

    [Fact]
    public void A_vote_counts_once_per_person()
    {
        Assert.True(SongVoteRules.ShouldAddVote(["tala", "bea"], "sky"));
        Assert.False(SongVoteRules.ShouldAddVote(["tala", "bea", "sky"], "sky"));
    }

    [Fact]
    public void You_can_only_take_back_a_vote_you_gave()
    {
        Assert.True(SongVoteRules.ShouldRemoveVote(["tala", "sky"], "sky"));
        Assert.False(SongVoteRules.ShouldRemoveVote(["tala"], "sky"));
    }

    [Fact]
    public void Votes_on_a_played_song_are_final()
    {
        Assert.True(SongVoteRules.CanChangeVote(isPlayed: false));
        Assert.False(SongVoteRules.CanChangeVote(isPlayed: true));
    }
}
