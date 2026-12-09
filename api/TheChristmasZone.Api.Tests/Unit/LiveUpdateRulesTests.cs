using System.Security.Claims;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>Who joins which hub group, and closing a friend's open connections.</summary>
public sealed class LiveUpdateRulesTests
{
    [Fact]
    public void A_friend_hears_everything_meant_for_everyone_and_for_friends()
    {
        var mika = new ClaimsPrincipal(new ClaimsIdentity([new Claim(PartyClaims.Slug, "mika")], "test"));

        Assert.Equal([PartyHubGroups.Everyone, PartyHubGroups.Friends], PartyHubGroups.For(mika));
    }

    [Fact]
    public void The_TV_hears_only_what_is_meant_for_everyone_and_for_the_TV()
    {
        var tv = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.Role, PartyRoles.Display)], "test"));

        Assert.Equal([PartyHubGroups.Everyone, PartyHubGroups.Display], PartyHubGroups.For(tv));
    }

    [Fact]
    public void Any_other_token_joins_nothing()
    {
        var nobody = new ClaimsPrincipal(new ClaimsIdentity([new Claim(PartyClaims.Name, "?")], "test"));

        Assert.Empty(PartyHubGroups.For(nobody));
    }

    [Fact]
    public void Closing_a_friends_connections_leaves_everyone_elses_open()
    {
        var connections = new FriendConnections();
        var mikaPhone = new FakeHubCallerContext("1");
        var mikaLaptop = new FakeHubCallerContext("2");
        var toni = new FakeHubCallerContext("3");
        connections.Add("mika", mikaPhone);
        connections.Add("mika", mikaLaptop);
        connections.Add("toni", toni);

        connections.CloseAllOf("mika");

        Assert.True(mikaPhone.WasClosed);
        Assert.True(mikaLaptop.WasClosed);
        Assert.False(toni.WasClosed);
    }

    [Fact]
    public void A_connection_that_already_left_is_not_closed_again()
    {
        var connections = new FriendConnections();
        var gone = new FakeHubCallerContext("1");
        connections.Add("mika", gone);
        connections.Remove("1");

        connections.CloseAllOf("mika");

        Assert.False(gone.WasClosed);
    }
}
