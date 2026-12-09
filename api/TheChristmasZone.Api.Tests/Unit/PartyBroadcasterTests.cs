using TheChristmasZone.Api.Features.Announcements;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>Each kind of change goes to the right audience, under the right name, with a small public payload.</summary>
public sealed class PartyBroadcasterTests
{
    private readonly RecordingHubContext _hub = new();
    private PartyBroadcaster Broadcaster => new(_hub);

    [Fact]
    public async Task A_recorded_result_goes_to_everyone_with_the_game()
    {
        await Broadcaster.ResultRecordedAsync("snowball-toss", CancellationToken.None);

        var sent = Assert.Single(_hub.Sent);
        Assert.Equal(new SentHubMessage("group:everyone", PartyHubEvents.ResultRecorded, sent.Arguments), sent);
        Assert.Equal(new ResultRecordedMessage("snowball-toss"), Assert.Single(sent.Arguments));
    }

    [Fact]
    public async Task A_new_announcement_goes_to_everyone_as_the_post_itself()
    {
        var post = new AnnouncementResponse(Guid.NewGuid(), DateTimeOffset.UtcNow, AnnouncementTag.Breaking, false,
            "Cake", "Now.", "andi");

        await Broadcaster.AnnouncementPostedAsync(post, CancellationToken.None);

        var sent = Assert.Single(_hub.Sent);
        Assert.Equal(("group:everyone", PartyHubEvents.AnnouncementPosted), (sent.Audience, sent.Event));
        Assert.Same(post, Assert.Single(sent.Arguments));
    }

    [Fact]
    public async Task A_Secret_Santa_change_goes_to_friends_only_and_carries_nothing()
    {
        await Broadcaster.SecretSantaChangedAsync(CancellationToken.None);

        var sent = Assert.Single(_hub.Sent);
        Assert.Equal(("group:friends", PartyHubEvents.SecretSantaChanged), (sent.Audience, sent.Event));
        Assert.Empty(sent.Arguments); // never the pairs
    }

    [Fact]
    public async Task Potluck_and_song_changes_go_to_friends_only_with_just_an_id()
    {
        var seat = Guid.NewGuid();
        var song = Guid.NewGuid();

        await Broadcaster.PotluckChangedAsync(seat, CancellationToken.None);
        await Broadcaster.SongsChangedAsync(song, CancellationToken.None);

        Assert.Equal(
        [
            new SentHubMessage("group:friends", PartyHubEvents.PotluckChanged, _hub.Sent[0].Arguments),
            new SentHubMessage("group:friends", PartyHubEvents.SongsChanged, _hub.Sent[1].Arguments)
        ], _hub.Sent);
        Assert.Equal(new PotluckChangedMessage(seat), Assert.Single(_hub.Sent[0].Arguments));
        Assert.Equal(new SongsChangedMessage(song), Assert.Single(_hub.Sent[1].Arguments));
    }

    [Fact]
    public async Task A_program_change_goes_to_everyone_with_just_the_event_slug()
    {
        await Broadcaster.ProgramChangedAsync("tekken-tournament", CancellationToken.None);
        await Broadcaster.ProgramChangedAsync(null, CancellationToken.None);

        Assert.All(_hub.Sent, sent => Assert.Equal(("group:everyone", PartyHubEvents.ProgramChanged), (sent.Audience, sent.Event)));
        Assert.Equal(new ProgramChangedMessage("tekken-tournament"), Assert.Single(_hub.Sent[0].Arguments));
        Assert.Equal(new ProgramChangedMessage(null), Assert.Single(_hub.Sent[1].Arguments));
    }

    [Fact]
    public async Task A_date_change_goes_to_everyone_and_a_tab_change_to_friends_both_without_a_payload()
    {
        await Broadcaster.PartyChangedAsync(CancellationToken.None);
        await Broadcaster.TabChangedAsync(CancellationToken.None);

        Assert.Equal(("group:everyone", PartyHubEvents.PartyChanged), (_hub.Sent[0].Audience, _hub.Sent[0].Event));
        Assert.Equal(("group:friends", PartyHubEvents.TabChanged), (_hub.Sent[1].Audience, _hub.Sent[1].Event));
        Assert.All(_hub.Sent, sent => Assert.Empty(sent.Arguments)); // never an amount
    }

    [Fact]
    public async Task A_guest_list_change_goes_to_everyone_with_just_the_slug()
    {
        await Broadcaster.GuestsChangedAsync("nova", CancellationToken.None);

        var sent = Assert.Single(_hub.Sent);
        Assert.Equal(("group:everyone", PartyHubEvents.GuestsChanged), (sent.Audience, sent.Event));
        Assert.Equal(new GuestsChangedMessage("nova"), Assert.Single(sent.Arguments));
    }
}
