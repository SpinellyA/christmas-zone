using System.Security.Cryptography;
using SkiaSharp;

namespace TheChristmasZone.Api.Features.Photos;

/// <summary>
/// Turns an uploaded profile photo into what the site stores and shows: a <see cref="Size"/>×<see cref="Size"/> WebP
/// square, cut from the middle of the picture. It uses SkiaSharp (MIT licence).
///
/// Decoding the picture and drawing it again means nothing but the pixels survives: the camera's EXIF metadata
/// (GPS location, phone model, time taken) is never copied into the new file. A phone photo's "which way up"
/// setting is applied first, so the square comes out the right way round.
/// </summary>
public static class PhotoProcessor
{
    /// <summary>The stored photo's width and height in pixels.</summary>
    public const int Size = 512;

    /// <summary>The biggest upload accepted, in bytes (8 MB).</summary>
    public const long MaxUploadBytes = 8 * 1024 * 1024;

    /// <summary>Pictures bigger than this many pixels are refused, so a tiny file can't unpack into gigabytes.</summary>
    public const long MaxSourcePixels = 50_000_000;

    public const string ContentType = "image/webp";
    private const int WebpQuality = 82;

    public const string TooBig = "That photo is over 8 MB. Pick a smaller one.";
    public const string Empty = "That photo is empty.";
    public const string NotAPhoto = "That file isn't a photo we can read. Use a JPEG, PNG or WebP.";
    public const string HeicNotSupported = "HEIC photos aren't supported yet. Save it as a JPEG (or take a screenshot) and try again.";
    public const string TooManyPixels = "That photo has too many pixels. Pick a smaller one.";

    private static readonly SKEncodedImageFormat[] Accepted =
        [SKEncodedImageFormat.Jpeg, SKEncodedImageFormat.Png, SKEncodedImageFormat.Webp];

    public static PhotoProcessingResult Process(byte[] upload)
    {
        if (upload.Length == 0)
        {
            return PhotoProcessingResult.Refused(Empty);
        }

        if (upload.Length > MaxUploadBytes)
        {
            return PhotoProcessingResult.Refused(TooBig);
        }

        using var data = SKData.CreateCopy(upload);
        using var codec = SKCodec.Create(data);
        if (codec is null)
        {
            return PhotoProcessingResult.Refused(NotAPhoto);
        }

        if (codec.EncodedFormat == SKEncodedImageFormat.Heif)
        {
            return PhotoProcessingResult.Refused(HeicNotSupported);
        }

        if (!Accepted.Contains(codec.EncodedFormat))
        {
            return PhotoProcessingResult.Refused(NotAPhoto);
        }

        if ((long)codec.Info.Width * codec.Info.Height > MaxSourcePixels)
        {
            return PhotoProcessingResult.Refused(TooManyPixels);
        }

        using var decoded = SKBitmap.Decode(codec);
        if (decoded is null)
        {
            return PhotoProcessingResult.Refused(NotAPhoto);
        }

        using var upright = TurnUpright(decoded, codec.EncodedOrigin);
        using var square = CentreSquare(upright);
        using var encoded = square.Encode(SKEncodedImageFormat.Webp, WebpQuality);

        var bytes = encoded.ToArray();
        return PhotoProcessingResult.Done(new ProcessedPhoto(bytes, ContentType, HashOf(bytes)));
    }

    /// <summary>The first 16 hex characters of the SHA-256 of the stored bytes: plenty to tell versions apart.</summary>
    public static string HashOf(byte[] bytes) => Convert.ToHexStringLower(SHA256.HashData(bytes))[..16];

    /// <summary>
    /// Phones often save a photo sideways and add a note (the EXIF orientation) saying how to turn it. Since that note
    /// is about to be dropped with the rest of the metadata, turn the pixels now.
    /// </summary>
    private static SKBitmap TurnUpright(SKBitmap source, SKEncodedOrigin origin)
    {
        float width = source.Width;
        float height = source.Height;
        var swapsSides = origin is SKEncodedOrigin.LeftTop or SKEncodedOrigin.RightTop
            or SKEncodedOrigin.RightBottom or SKEncodedOrigin.LeftBottom;

        var upright = swapsSides
            ? new SKBitmap(source.Height, source.Width)
            : new SKBitmap(source.Width, source.Height);

        using var canvas = new SKCanvas(upright);
        switch (origin)
        {
            case SKEncodedOrigin.TopRight: // mirrored left to right
                canvas.Translate(width, 0);
                canvas.Scale(-1, 1);
                break;
            case SKEncodedOrigin.BottomRight: // upside down
                canvas.Translate(width, height);
                canvas.RotateDegrees(180);
                break;
            case SKEncodedOrigin.BottomLeft: // mirrored top to bottom
                canvas.Translate(0, height);
                canvas.Scale(1, -1);
                break;
            case SKEncodedOrigin.LeftTop: // mirrored along the diagonal
                canvas.Scale(-1, 1);
                canvas.RotateDegrees(90);
                break;
            case SKEncodedOrigin.RightTop: // needs a quarter turn clockwise
                canvas.Translate(height, 0);
                canvas.RotateDegrees(90);
                break;
            case SKEncodedOrigin.RightBottom: // mirrored along the other diagonal
                canvas.Translate(height, width);
                canvas.Scale(1, -1);
                canvas.RotateDegrees(90);
                break;
            case SKEncodedOrigin.LeftBottom: // needs a quarter turn anticlockwise
                canvas.Translate(0, width);
                canvas.RotateDegrees(-90);
                break;
        }

        canvas.DrawBitmap(source, 0, 0, SKSamplingOptions.Default, null);
        return upright;
    }

    /// <summary>Cuts the biggest square out of the middle and scales it to <see cref="Size"/>×<see cref="Size"/>.</summary>
    private static SKBitmap CentreSquare(SKBitmap source)
    {
        var side = Math.Min(source.Width, source.Height);
        var left = (source.Width - side) / 2;
        var top = (source.Height - side) / 2;

        var square = new SKBitmap(Size, Size);
        using var canvas = new SKCanvas(square);
        canvas.Clear(SKColors.White); // a see-through PNG gets a white background rather than black
        canvas.DrawBitmap(
            source,
            new SKRect(left, top, left + side, top + side),
            new SKRect(0, 0, Size, Size),
            new SKSamplingOptions(SKCubicResampler.Mitchell),
            null);
        return square;
    }
}
