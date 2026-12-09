using TheChristmasZone.Api.Features.FriendLocations;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Tests.TestData;

/// <summary>
/// Where the test friends live. Mika and Bea have exact pins (six decimals, so a leak of the exact number is easy to spot
/// in any JSON or log), Toni and Tala live at the TCZ House, and everyone else (the Host, Andi, included) is unplaced.
/// </summary>
public static class TestLocations
{
    /// <summary>The blur secret in the tests. A test value for this app only.</summary>
    public const string BlurSecret = "tests-only-blur-secret-0123456789-abcdefghij";

    /// <summary>The same blur the test API uses, to work out what it should answer.</summary>
    public static readonly LocationBlur Blur = new(new LocationSettings(BlurSecret));

    /// <summary>Mika's exact pin, in Banilad.</summary>
    public static readonly GeoPoint MikaPin = new(10.343127, 123.912749);

    /// <summary>Bea's exact pin, by IT Park.</summary>
    public static readonly GeoPoint BeaPin = new(10.330412, 123.906183);

    public static readonly Dictionary<string, GeoPoint> Pins = new()
    {
        ["mika"] = MikaPin,
        ["bea"] = BeaPin
    };

    public static readonly string[] AtTheHouse = ["toni", "tala"];

    /// <summary>Puts the pins and House flags above on the matching rows.</summary>
    public static void ApplyTo(IReadOnlyDictionary<string, Participant> participantsBySlug)
    {
        foreach (var (slug, pin) in Pins)
        {
            participantsBySlug[slug].PlaceHomeAt(pin.Lat, pin.Lng);
        }

        foreach (var slug in AtTheHouse)
        {
            participantsBySlug[slug].MoveIntoHouse();
        }
    }

    /// <summary>The ways an exact pin could show up in text: the numbers as JSON, logs or invariant strings write them.</summary>
    public static IEnumerable<string> ExactNumbers(GeoPoint pin) =>
    [
        pin.Lat.ToString(System.Globalization.CultureInfo.InvariantCulture),
        pin.Lng.ToString(System.Globalization.CultureInfo.InvariantCulture)
    ];
}
