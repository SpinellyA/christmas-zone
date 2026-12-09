using System.Net;
using Microsoft.AspNetCore.HttpOverrides;

namespace TheChristmasZone.Api.Shared.Security;

/// <summary>
/// The "ForwardedHeaders" section of the settings. Behind a hosting proxy every request arrives from the proxy's
/// address, so the per-IP rate limits would lump all callers together. With <paramref name="Enabled"/> on, the API
/// reads the real caller from the proxy's <c>X-Forwarded-For</c> header instead, but only from proxies it trusts.
/// </summary>
/// <param name="Enabled">Off by default: with no proxy in front, nobody should be able to fake their IP with a header.</param>
/// <param name="KnownProxies">Proxy IP addresses to trust, e.g. "10.0.0.5". Without any, only a proxy on this machine is trusted.</param>
/// <param name="KnownNetworks">Proxy networks to trust, e.g. "10.0.0.0/8".</param>
/// <param name="TrustAnyProxy">
/// Trust the header from anywhere. Only for hosts where the API can't be reached except through the proxy.
/// </param>
/// <param name="ForwardedForHeaderName">
/// The header that carries the caller's IP. Default <c>X-Forwarded-For</c>. On Render, <c>CF-Connecting-IP</c>:
/// Render's edge (Cloudflare) sets it to the real caller and refuses requests that try to send their own, while
/// <c>X-Forwarded-For</c> there keeps whatever the caller wrote and then gains several proxy addresses (see DEPLOY.md).
/// </param>
public sealed record ForwardedHeadersSettings(
    bool Enabled = false,
    string[]? KnownProxies = null,
    string[]? KnownNetworks = null,
    bool TrustAnyProxy = false,
    string? ForwardedForHeaderName = null)
{
    public const string SectionName = "ForwardedHeaders";

    public static ForwardedHeadersSettings From(IConfiguration configuration) =>
        configuration.GetSection(SectionName).Get<ForwardedHeadersSettings>() ?? new ForwardedHeadersSettings();

    /// <summary>Copies these settings onto ASP.NET Core's forwarded-headers options.</summary>
    public void ApplyTo(ForwardedHeadersOptions options)
    {
        options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
        // One proxy in front: take the address it saw, ignore anything a caller wrote further back in the header.
        options.ForwardLimit = 1;
        if (!string.IsNullOrWhiteSpace(ForwardedForHeaderName))
        {
            options.ForwardedForHeaderName = ForwardedForHeaderName.Trim();
        }

        var proxies = KnownProxies ?? [];
        var networks = KnownNetworks ?? [];
        if (!TrustAnyProxy && proxies.Length == 0 && networks.Length == 0)
        {
            return; // ASP.NET Core's default: trust a proxy on this machine (loopback) only.
        }

        options.KnownProxies.Clear();
        options.KnownIPNetworks.Clear();
        foreach (var proxy in proxies)
        {
            options.KnownProxies.Add(IPAddress.Parse(proxy));
        }

        foreach (var network in networks)
        {
            options.KnownIPNetworks.Add(System.Net.IPNetwork.Parse(network));
        }
    }
}
