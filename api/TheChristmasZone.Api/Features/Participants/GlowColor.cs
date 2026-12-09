using System.Globalization;
using System.Text.RegularExpressions;

namespace TheChristmasZone.Api.Features.Participants;

/// <summary>
/// The rules for a person's glow colour, the same as the web app's <c>glowColor.ts</c>:
/// <list type="bullet">
/// <item>Only <c>#rrggbb</c> is accepted (any casing); it's stored in lower case.</item>
/// <item>It has to glow on the black sky: at least 3:1 contrast against #000 (WCAG's ratio for large text and UI
/// parts, i.e. a relative luminance of at least 0.1).</item>
/// <item>A darker colour isn't refused. It keeps its hue and saturation and its HSL lightness goes up, a thousandth at
/// a time, just until it passes. Greys work the same way (black becomes #5a5a5a).</item>
/// </list>
/// </summary>
public static partial class GlowColor
{
    public const double MinContrastOnBlack = 3.0;

    public const string WrongShape = "A colour is # and six hex digits, like #4c9bff.";

    /// <summary>The note people see when their colour was lifted before saving.</summary>
    public const string BrightenedNote = "Brightened a little so it glows on the night sky.";

    /// <summary>True for <c>#rrggbb</c> (any casing, spaces at the ends ignored).</summary>
    public static bool IsHex(string? value) => value is not null && HexPattern().IsMatch(value.Trim());

    /// <summary>WCAG relative luminance of <c>#rrggbb</c>: 0 for black, 1 for white.</summary>
    public static double RelativeLuminance(string hex)
    {
        var (red, green, blue) = ChannelsOf(hex);
        return 0.2126 * Linear(red) + 0.7152 * Linear(green) + 0.0722 * Linear(blue);
    }

    /// <summary>How much the colour stands out from pure black, from 1:1 (black) to 21:1 (white).</summary>
    public static double ContrastOnBlack(string hex) => (RelativeLuminance(hex) + 0.05) / 0.05;

    /// <summary>
    /// The colour as it will be stored: lower case and bright enough to glow on black (see the class notes).
    /// Throws for anything that isn't <c>#rrggbb</c>: check with <see cref="IsHex"/> (the validators do) first.
    /// </summary>
    public static NormalizedGlowColor Normalize(string value)
    {
        if (!IsHex(value))
        {
            throw new ArgumentException(WrongShape, nameof(value));
        }

        var color = value.Trim().ToLowerInvariant();
        if (ContrastOnBlack(color) >= MinContrastOnBlack)
        {
            return new NormalizedGlowColor(color, WasBrightened: false);
        }

        var (hue, saturation, lightness) = HslOf(color);
        for (var step = (int)Math.Ceiling(lightness * 1000); step <= 1000; step++)
        {
            var lifted = HexFromHsl(hue, saturation, step / 1000.0);
            if (ContrastOnBlack(lifted) >= MinContrastOnBlack)
            {
                return new NormalizedGlowColor(lifted, WasBrightened: true);
            }
        }

        return new NormalizedGlowColor("#ffffff", WasBrightened: true);
    }

    private static (int Red, int Green, int Blue) ChannelsOf(string hex)
    {
        var value = int.Parse(hex.AsSpan(1, 6), NumberStyles.HexNumber, CultureInfo.InvariantCulture);
        return ((value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff);
    }

    private static double Linear(int channel)
    {
        var srgb = channel / 255.0;
        return srgb <= 0.04045 ? srgb / 12.92 : Math.Pow((srgb + 0.055) / 1.055, 2.4);
    }

    private static (double Hue, double Saturation, double Lightness) HslOf(string hex)
    {
        var (r, g, b) = ChannelsOf(hex);
        double red = r / 255.0, green = g / 255.0, blue = b / 255.0;
        var max = Math.Max(red, Math.Max(green, blue));
        var min = Math.Min(red, Math.Min(green, blue));
        var lightness = (max + min) / 2;
        var delta = max - min;
        if (delta == 0)
        {
            return (0, 0, lightness);
        }

        var saturation = delta / (1 - Math.Abs(2 * lightness - 1));
        double hue;
        if (max == red)
        {
            hue = (green - blue) / delta % 6;
        }
        else if (max == green)
        {
            hue = (blue - red) / delta + 2;
        }
        else
        {
            hue = (red - green) / delta + 4;
        }

        hue *= 60;
        return (hue < 0 ? hue + 360 : hue, saturation, lightness);
    }

    private static string HexFromHsl(double hue, double saturation, double lightness)
    {
        var chroma = (1 - Math.Abs(2 * lightness - 1)) * saturation;
        var x = chroma * (1 - Math.Abs(hue / 60 % 2 - 1));
        var m = lightness - chroma / 2;
        var (red, green, blue) = hue switch
        {
            < 60 => (chroma, x, 0.0),
            < 120 => (x, chroma, 0.0),
            < 180 => (0.0, chroma, x),
            < 240 => (0.0, x, chroma),
            < 300 => (x, 0.0, chroma),
            _ => (chroma, 0.0, x)
        };

        return $"#{ToByte(red + m):x2}{ToByte(green + m):x2}{ToByte(blue + m):x2}";
    }

    private static int ToByte(double channel) =>
        Math.Clamp((int)Math.Round(channel * 255, MidpointRounding.AwayFromZero), 0, 255);

    [GeneratedRegex("^#[0-9a-fA-F]{6}$")]
    private static partial Regex HexPattern();
}
