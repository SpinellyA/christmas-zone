namespace TheChristmasZone.Api.Features.Photos;

/// <summary>A photo ready to store: the bytes, their content type, and a short hash that names this version.</summary>
public sealed record ProcessedPhoto(byte[] Bytes, string ContentType, string Hash);
