using System.Buffers.Binary;
using System.Text;
using SkiaSharp;

namespace TheChristmasZone.Api.Tests.TestData;

/// <summary>
/// Small made-up pictures for the photo tests: the left half red and the right half blue, so a test can tell whether
/// the picture was turned or cropped. Optionally with camera metadata (EXIF) added, like a phone photo.
/// </summary>
public static class TestImages
{
    /// <summary>Text hidden in the fake EXIF block. It must never show up in a stored photo.</summary>
    public const string SecretInMetadata = "GPS 10.3557N 123.9054E SECRET";

    /// <summary>The EXIF "which way up" value for "turn a quarter clockwise to view".</summary>
    public const ushort TurnClockwise = 6;

    public static byte[] RedLeftBlueRight(int width, int height, SKEncodedImageFormat format, int quality = 90)
    {
        using var bitmap = new SKBitmap(width, height);
        using (var canvas = new SKCanvas(bitmap))
        {
            using var red = new SKPaint { Color = SKColors.Red };
            using var blue = new SKPaint { Color = SKColors.Blue };
            canvas.DrawRect(0, 0, width / 2f, height, red);
            canvas.DrawRect(width / 2f, 0, width / 2f, height, blue);
        }

        using var data = bitmap.Encode(format, quality);
        return data.ToArray();
    }

    /// <summary>
    /// A JPEG with an EXIF block, the way a phone saves one: an orientation (<paramref name="orientation"/>) and a
    /// description holding <see cref="SecretInMetadata"/>.
    /// </summary>
    public static byte[] JpegWithExif(int width, int height, ushort orientation)
    {
        var jpeg = RedLeftBlueRight(width, height, SKEncodedImageFormat.Jpeg);
        var exif = ExifBlock(orientation, SecretInMetadata);

        // A JPEG starts with FF D8; the EXIF block (an "APP1" segment) goes straight after it.
        var segment = new byte[4 + exif.Length];
        segment[0] = 0xFF;
        segment[1] = 0xE1;
        BinaryPrimitives.WriteUInt16BigEndian(segment.AsSpan(2), (ushort)(exif.Length + 2));
        exif.CopyTo(segment, 4);

        return [.. jpeg[..2], .. segment, .. jpeg[2..]];
    }

    /// <summary>"Exif\0\0", then a little-endian TIFF header with one directory of two entries.</summary>
    private static byte[] ExifBlock(ushort orientation, string description)
    {
        var text = Encoding.ASCII.GetBytes(description + "\0");
        const int directoryStart = 8;
        const int entryCount = 2;
        const int textStart = directoryStart + 2 + entryCount * 12 + 4;

        var tiff = new byte[textStart + text.Length];
        "II"u8.CopyTo(tiff);
        BinaryPrimitives.WriteUInt16LittleEndian(tiff.AsSpan(2), 42);
        BinaryPrimitives.WriteUInt32LittleEndian(tiff.AsSpan(4), directoryStart);
        BinaryPrimitives.WriteUInt16LittleEndian(tiff.AsSpan(directoryStart), entryCount);

        // Entry 1: ImageDescription (0x010E), ASCII, stored further on.
        var entry = directoryStart + 2;
        BinaryPrimitives.WriteUInt16LittleEndian(tiff.AsSpan(entry), 0x010E);
        BinaryPrimitives.WriteUInt16LittleEndian(tiff.AsSpan(entry + 2), 2);
        BinaryPrimitives.WriteUInt32LittleEndian(tiff.AsSpan(entry + 4), (uint)text.Length);
        BinaryPrimitives.WriteUInt32LittleEndian(tiff.AsSpan(entry + 8), textStart);

        // Entry 2: Orientation (0x0112), one SHORT, stored in the entry itself.
        entry += 12;
        BinaryPrimitives.WriteUInt16LittleEndian(tiff.AsSpan(entry), 0x0112);
        BinaryPrimitives.WriteUInt16LittleEndian(tiff.AsSpan(entry + 2), 3);
        BinaryPrimitives.WriteUInt32LittleEndian(tiff.AsSpan(entry + 4), 1);
        BinaryPrimitives.WriteUInt16LittleEndian(tiff.AsSpan(entry + 8), orientation);

        // No next directory (the 4 zero bytes are already there), then the description text.
        text.CopyTo(tiff, textStart);

        return [.. "Exif\0\0"u8, .. tiff];
    }
}
