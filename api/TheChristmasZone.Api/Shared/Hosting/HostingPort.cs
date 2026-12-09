using System.Globalization;

namespace TheChristmasZone.Api.Shared.Hosting;

/// <summary>
/// Hosts like Render tell the app which port to listen on with a <c>PORT</c> environment variable (Render's default is
/// 10000). When it's set, the API listens on that port on every network interface, which is what a container needs.
/// When it isn't (your own machine), nothing changes: <c>launchSettings.json</c> decides, as before.
/// </summary>
public static class HostingPort
{
    /// <summary>The setting the host hands the port in.</summary>
    public const string SettingName = "PORT";

    /// <summary>
    /// The address to listen on for a <c>PORT</c> value, e.g. <c>"10000"</c> → <c>http://0.0.0.0:10000</c>,
    /// or null when there's no value. A value that isn't a port number (1 to 65535) stops the start with a clear message.
    /// </summary>
    public static string? ListenUrlFor(string? port)
    {
        if (string.IsNullOrWhiteSpace(port))
        {
            return null;
        }

        if (!int.TryParse(port.Trim(), NumberStyles.None, CultureInfo.InvariantCulture, out var number)
            || number is < 1 or > 65535)
        {
            throw new InvalidOperationException(
                $"The {SettingName} setting must be a port number from 1 to 65535, not '{port}'.");
        }

        return $"http://0.0.0.0:{number}";
    }
}
