using System.Text;
using SkiaSharp;
using TheChristmasZone.Api.Features.Photos;
using TheChristmasZone.Api.Tests.TestData;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>Uploaded photos become a 512×512 WebP square from the middle, with the camera's metadata gone.</summary>
public sealed class PhotoProcessorTests
{
    private static ProcessedPhoto Process(byte[] upload)
    {
        var result = PhotoProcessor.Process(upload);
        Assert.Null(result.Problem);
        return result.Photo!;
    }

    private static SKBitmap Decode(ProcessedPhoto photo) => SKBitmap.Decode(photo.Bytes);

    private static bool IsRed(SKColor color) => color.Red > 180 && color.Blue < 80;
    private static bool IsBlue(SKColor color) => color.Blue > 180 && color.Red < 80;

    [Theory]
    [InlineData(SKEncodedImageFormat.Jpeg)]
    [InlineData(SKEncodedImageFormat.Png)]
    [InlineData(SKEncodedImageFormat.Webp)]
    public void A_JPEG_PNG_or_WebP_becomes_a_512_pixel_WebP_square(SKEncodedImageFormat format)
    {
        var photo = Process(TestImages.RedLeftBlueRight(1200, 800, format));

        using var codec = SKCodec.Create(new MemoryStream(photo.Bytes));
        Assert.Equal(SKEncodedImageFormat.Webp, codec.EncodedFormat);
        Assert.Equal(PhotoProcessor.Size, codec.Info.Width);
        Assert.Equal(PhotoProcessor.Size, codec.Info.Height);
        Assert.Equal("image/webp", photo.ContentType);
    }

    [Fact]
    public void A_wide_photo_is_cut_to_the_square_in_its_middle()
    {
        // 300×100: red on the left half, blue on the right. The middle square is x 100..200,
        // so the result is red on its left half and blue on its right.
        using var square = Decode(Process(TestImages.RedLeftBlueRight(300, 100, SKEncodedImageFormat.Png)));

        Assert.True(IsRed(square.GetPixel(100, 256)));
        Assert.True(IsBlue(square.GetPixel(412, 256)));
    }

    [Fact]
    public void A_small_photo_is_scaled_up_to_the_same_size()
    {
        using var square = Decode(Process(TestImages.RedLeftBlueRight(40, 40, SKEncodedImageFormat.Png)));

        Assert.Equal((512, 512), (square.Width, square.Height));
    }

    [Fact]
    public void The_cameras_metadata_is_not_kept()
    {
        var upload = TestImages.JpegWithExif(400, 300, orientation: 1);
        Assert.Contains(TestImages.SecretInMetadata, Encoding.ASCII.GetString(upload)); // it really was there

        var stored = Encoding.ASCII.GetString(Process(upload).Bytes);

        Assert.DoesNotContain(TestImages.SecretInMetadata, stored);
        Assert.DoesNotContain("Exif", stored);
    }

    [Fact]
    public void A_sideways_phone_photo_is_turned_the_right_way_up()
    {
        // Saved 200×100 with "turn a quarter clockwise to view": viewed, the red left half is on top.
        using var square = Decode(Process(TestImages.JpegWithExif(200, 100, TestImages.TurnClockwise)));

        Assert.True(IsRed(square.GetPixel(256, 100)), $"top was {square.GetPixel(256, 100)}");
        Assert.True(IsBlue(square.GetPixel(256, 412)), $"bottom was {square.GetPixel(256, 412)}");
    }

    [Fact]
    public void The_same_photo_gets_the_same_hash_and_a_different_one_another()
    {
        var first = Process(TestImages.RedLeftBlueRight(100, 100, SKEncodedImageFormat.Png));
        var again = Process(TestImages.RedLeftBlueRight(100, 100, SKEncodedImageFormat.Png));
        var other = Process(TestImages.RedLeftBlueRight(100, 50, SKEncodedImageFormat.Png));

        Assert.Matches("^[0-9a-f]{16}$", first.Hash);
        Assert.Equal(first.Hash, again.Hash);
        Assert.NotEqual(first.Hash, other.Hash);
    }

    [Fact]
    public void A_file_that_is_not_a_photo_is_refused()
    {
        var result = PhotoProcessor.Process(Encoding.UTF8.GetBytes("This is a text file, honest."));

        Assert.Null(result.Photo);
        Assert.Equal(PhotoProcessor.NotAPhoto, result.Problem);
    }

    [Fact]
    public void A_GIF_is_refused()
    {
        var result = PhotoProcessor.Process(Encoding.ASCII.GetBytes("GIF89a").Concat(new byte[64]).ToArray());

        Assert.Equal(PhotoProcessor.NotAPhoto, result.Problem);
    }

    [Fact]
    public void An_empty_file_is_refused()
    {
        Assert.Equal(PhotoProcessor.Empty, PhotoProcessor.Process([]).Problem);
    }

    [Fact]
    public void A_file_over_8_MB_is_refused_before_it_is_read()
    {
        var result = PhotoProcessor.Process(new byte[PhotoProcessor.MaxUploadBytes + 1]);

        Assert.Equal(PhotoProcessor.TooBig, result.Problem);
    }
}
