using System.Net;
using System.Security.Claims;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.HttpOverrides;
using TheChristmasZone.Api.Features.Invites;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>Who may call what, the proxy settings, and fresh invite secrets.</summary>
public sealed class SecurityRulesTests
{
    private static ClaimsPrincipal Friend(string slug) =>
        new(new ClaimsIdentity([new Claim(PartyClaims.Slug, slug)], "test"));

    private static ClaimsPrincipal PartyScreen() =>
        new(new ClaimsIdentity([new Claim(ClaimTypes.Role, PartyRoles.Display)], "test"));

    private static Endpoint Route(params object[] metadata) =>
        new(_ => Task.CompletedTask, new EndpointMetadataCollection(metadata), "test route");

    [Fact]
    public void A_friend_may_call_any_signed_in_route()
    {
        Assert.True(PartyScreenAccess.Allows(Friend("mika"), Route()));
        Assert.True(PartyScreenAccess.Allows(Friend("mika"), Route(new ShownOnPartyScreen())));
    }

    [Fact]
    public void The_party_screen_may_call_only_routes_shown_on_it()
    {
        Assert.True(PartyScreenAccess.Allows(PartyScreen(), Route(new ShownOnPartyScreen())));
        Assert.False(PartyScreenAccess.Allows(PartyScreen(), Route()));
        Assert.False(PartyScreenAccess.Allows(PartyScreen(), null));
    }

    [Fact]
    public void A_token_that_is_neither_is_refused()
    {
        var nobody = new ClaimsPrincipal(new ClaimsIdentity([new Claim("name", "?")], "test"));

        Assert.False(PartyScreenAccess.Allows(nobody, Route(new ShownOnPartyScreen())));
    }

    [Fact]
    public void Forwarded_headers_trust_only_a_local_proxy_unless_told_otherwise()
    {
        var defaults = new ForwardedHeadersOptions();
        var options = new ForwardedHeadersOptions();

        new ForwardedHeadersSettings(Enabled: true).ApplyTo(options);

        Assert.Equal(ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto, options.ForwardedHeaders);
        Assert.Equal(1, options.ForwardLimit);
        // ASP.NET Core's own default (loopback only) is left as it is.
        Assert.Equal(defaults.KnownProxies, options.KnownProxies);
        Assert.Equal(defaults.KnownIPNetworks, options.KnownIPNetworks);
        Assert.True(options.KnownProxies.Count + options.KnownIPNetworks.Count > 0);
    }

    [Fact]
    public void Forwarded_headers_can_name_the_proxies_to_trust()
    {
        var options = new ForwardedHeadersOptions();

        new ForwardedHeadersSettings(Enabled: true, KnownProxies: ["10.0.0.5"], KnownNetworks: ["172.16.0.0/12"])
            .ApplyTo(options);

        Assert.Equal([IPAddress.Parse("10.0.0.5")], options.KnownProxies);
        Assert.Equal([System.Net.IPNetwork.Parse("172.16.0.0/12")], options.KnownIPNetworks);
    }

    [Fact]
    public void Trusting_any_proxy_clears_the_lists()
    {
        var options = new ForwardedHeadersOptions();

        new ForwardedHeadersSettings(Enabled: true, TrustAnyProxy: true).ApplyTo(options);

        Assert.Empty(options.KnownProxies);
        Assert.Empty(options.KnownIPNetworks);
    }

    [Fact]
    public void The_caller_ip_header_is_X_Forwarded_For_unless_named()
    {
        var plain = new ForwardedHeadersOptions();
        var named = new ForwardedHeadersOptions();

        new ForwardedHeadersSettings(Enabled: true).ApplyTo(plain);
        new ForwardedHeadersSettings(Enabled: true, ForwardedForHeaderName: " CF-Connecting-IP ").ApplyTo(named);

        Assert.Equal("X-Forwarded-For", plain.ForwardedForHeaderName);
        Assert.Equal("CF-Connecting-IP", named.ForwardedForHeaderName);
    }

    [Fact]
    public async Task With_Renders_settings_the_caller_ip_comes_from_CF_Connecting_IP_not_a_faked_X_Forwarded_For()
    {
        var options = new ForwardedHeadersOptions();
        new ForwardedHeadersSettings(Enabled: true, TrustAnyProxy: true, ForwardedForHeaderName: "CF-Connecting-IP")
            .ApplyTo(options);
        var context = new DefaultHttpContext();
        context.Connection.RemoteIpAddress = IPAddress.Parse("10.201.4.7"); // Render's internal proxy
        context.Request.Headers["CF-Connecting-IP"] = "203.0.113.9"; // set by the edge, can't be sent by a caller
        context.Request.Headers["X-Forwarded-For"] = "198.51.100.1, 203.0.113.9, 172.71.0.5, 10.201.4.7"; // first one faked
        var middleware = new ForwardedHeadersMiddleware(
            _ => Task.CompletedTask,
            Microsoft.Extensions.Logging.Abstractions.NullLoggerFactory.Instance,
            Microsoft.Extensions.Options.Options.Create(options));

        await middleware.Invoke(context);

        Assert.Equal(IPAddress.Parse("203.0.113.9"), context.Connection.RemoteIpAddress);
    }

    [Fact]
    public void New_codes_are_six_digits_leading_zeros_included()
    {
        for (var attempt = 0; attempt < 500; attempt++)
        {
            Assert.Matches("^[0-9]{6}$", InviteSecrets.NewCode());
        }
    }

    [Fact]
    public void New_codes_are_random()
    {
        var codes = Enumerable.Range(0, 200).Select(_ => InviteSecrets.NewCode()).ToList();

        // 200 draws from a million: a handful of repeats at most, and every digit turns up somewhere.
        Assert.True(codes.Distinct().Count() >= 195);
        Assert.All("0123456789", digit => Assert.Contains(codes, code => code.Contains(digit)));
    }

    [Fact]
    public void New_links_are_16_random_characters_and_never_the_same()
    {
        var first = InviteSecrets.NewLinkToken();
        var second = InviteSecrets.NewLinkToken();

        Assert.Matches("^[a-z2-9]{16}$", first);
        Assert.NotEqual(first, second);
    }
}
