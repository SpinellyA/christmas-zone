using TheChristmasZone.Api.Shared.Hosting;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>Listening on the port the host hands out (Render's PORT), and leaving local runs alone.</summary>
public sealed class HostingPortTests
{
    [Theory]
    [InlineData("10000", "http://0.0.0.0:10000")]
    [InlineData(" 8080 ", "http://0.0.0.0:8080")]
    [InlineData("1", "http://0.0.0.0:1")]
    [InlineData("65535", "http://0.0.0.0:65535")]
    public void A_port_becomes_an_address_on_every_interface(string port, string expected) =>
        Assert.Equal(expected, HostingPort.ListenUrlFor(port));

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void No_port_changes_nothing(string? port) => Assert.Null(HostingPort.ListenUrlFor(port));

    [Theory]
    [InlineData("0")]
    [InlineData("65536")]
    [InlineData("-1")]
    [InlineData("80a")]
    [InlineData("http://0.0.0.0:80")]
    public void Anything_else_stops_the_start_and_says_why(string port)
    {
        var problem = Assert.Throws<InvalidOperationException>(() => HostingPort.ListenUrlFor(port));
        Assert.Contains("PORT", problem.Message);
    }
}
