using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Admin;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// The first Host comes from the settings. The test API made Andi that way when it started; the other tests here run
/// inside a transaction that is rolled back, so they can pretend there's no Host without changing anything.
/// </summary>
[Collection(WritesCollection.Name)]
public sealed class HostBootstrapTests(PartyApiFactory factory)
{
    private readonly CodeHasher _codes = new();
    private readonly ListLogger _log = new();

    private Task<bool> EnsureHostAsync(PartyDbContext db, HostSettings settings) =>
        HostBootstrap.EnsureHostAsync(db, _codes, settings, TimeProvider.System, _log, CancellationToken.None);

    /// <summary>A context with an open transaction in which nobody is the Host.</summary>
    private async Task<PartyDbContext> WithoutAHostAsync()
    {
        var db = factory.CreateDbContext();
        await db.Database.BeginTransactionAsync();
        await db.Participants.ExecuteUpdateAsync(person => person.SetProperty(p => p.IsHost, false));
        return db;
    }

    [Fact]
    public async Task The_test_API_made_Andi_the_Host_from_the_settings_already_joined()
    {
        await using var db = factory.CreateDbContext();

        var andi = await db.Participants.SingleAsync(person => person.IsHost);

        Assert.Equal(("andi", "Andi", "Alpha Andi"), (andi.Slug, andi.Tag, andi.FullName));
        Assert.Equal(ParticipantStatus.Joined, andi.Status);
        Assert.NotNull(andi.JoinedAt);
        Assert.True(_codes.Verify(andi.CodeHash, PartyApiFactory.TestCode));
    }

    [Fact]
    public async Task With_a_Host_already_there_the_settings_change_nothing()
    {
        await using var db = factory.CreateDbContext();
        var before = await db.Participants.CountAsync();

        var created = await EnsureHostAsync(db, new HostSettings("Somebody Else", "Some Body", "111111"));

        Assert.False(created);
        Assert.Equal(before, await db.Participants.CountAsync());
    }

    [Fact]
    public async Task With_no_Host_the_settings_make_one_who_has_joined()
    {
        await using var db = await WithoutAHostAsync();

        var created = await EnsureHostAsync(db, new HostSettings("  Holly  Host ", " Holly Berry ", "013579"));
        var host = await db.Participants.SingleAsync(person => person.IsHost);

        Assert.True(created);
        Assert.Equal(("holly-host", "Holly Host", "Holly Berry"), (host.Slug, host.Tag, host.FullName));
        Assert.Equal(ParticipantStatus.Joined, host.Status);
        Assert.True(_codes.Verify(host.CodeHash, "013579"));
        Assert.DoesNotContain(_log.Entries, entry => entry.Message.Contains("013579"));
    }

    [Fact]
    public async Task With_no_Host_and_no_settings_it_warns_and_carries_on()
    {
        await using var db = await WithoutAHostAsync();

        var created = await EnsureHostAsync(db, new HostSettings(Tag: "Holly"));

        Assert.False(created);
        Assert.False(await db.Participants.AnyAsync(person => person.IsHost));
        Assert.Contains((LogLevel.Warning, HostBootstrap.MissingSettingsWarning), _log.Entries);
    }

    [Theory]
    [InlineData("Holly", "Holly Berry", "12345")] // not six digits
    [InlineData("Holly", "Holly Berry", "12345a")]
    [InlineData("H", "Holly Berry", "123456")] // a tag that's too short
    [InlineData("MIKA", "Holly Berry", "123456")] // someone else's tag
    public async Task Wrong_settings_stop_the_API_starting(string tag, string fullName, string code)
    {
        await using var db = await WithoutAHostAsync();

        await Assert.ThrowsAsync<InvalidOperationException>(() => EnsureHostAsync(db, new HostSettings(tag, fullName, code)));
    }
}
