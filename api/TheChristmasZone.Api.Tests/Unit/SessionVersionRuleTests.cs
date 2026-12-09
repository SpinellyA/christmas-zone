using System.Security.Claims;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>A friend's token is only good while it carries their current session version.</summary>
public sealed class SessionVersionRuleTests
{
    private static ClaimsPrincipal Friend(string? sessionVersion)
    {
        List<Claim> claims = [new(PartyClaims.Slug, "mika")];
        if (sessionVersion is not null)
        {
            claims.Add(new Claim(PartyClaims.SessionVersion, sessionVersion));
        }

        return new ClaimsPrincipal(new ClaimsIdentity(claims, "test"));
    }

    [Fact]
    public void A_token_from_the_current_session_is_accepted()
    {
        Assert.True(SessionVersionRule.Accepts(Friend("3"), currentVersion: 3));
    }

    [Theory]
    [InlineData("2")] // signed before the latest code reset
    [InlineData("4")] // from the future: never issued by this database
    [InlineData("three")]
    [InlineData("")]
    public void Any_other_version_is_refused(string version)
    {
        Assert.False(SessionVersionRule.Accepts(Friend(version), currentVersion: 3));
    }

    [Fact]
    public void A_token_without_a_version_is_refused()
    {
        Assert.False(SessionVersionRule.Accepts(Friend(null), currentVersion: 0));
    }

    [Fact]
    public void A_token_for_someone_no_longer_on_the_guest_list_is_refused()
    {
        Assert.False(SessionVersionRule.Accepts(Friend("0"), currentVersion: null));
    }

    [Fact]
    public void The_TVs_token_names_nobody_so_no_reset_ends_it()
    {
        var tv = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.Role, PartyRoles.Display)], "test"));

        Assert.True(SessionVersionRule.Accepts(tv, currentVersion: null));
    }
}
