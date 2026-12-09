using System.ComponentModel.DataAnnotations;

namespace TheChristmasZone.Api.Features.Participants;

/// <summary>
/// A participant's profile photo, already shrunk to a small square with its metadata removed (see
/// <c>Features/Photos/PhotoProcessor.cs</c>). One per participant; deleted with them.
/// </summary>
public class ParticipantPhoto
{
    [Key]
    public int ParticipantId { get; set; }
    public Participant Participant { get; set; } = null!;

    public required byte[] Bytes { get; set; }

    /// <summary>"image/webp".</summary>
    public required string ContentType { get; set; }

    /// <summary>
    /// A short fingerprint of <see cref="Bytes"/>. It goes in the photo's address (<c>?v=...</c>) and its ETag, so a
    /// new photo gets a new address and browsers can keep the old one cached forever.
    /// </summary>
    public required string Hash { get; set; }
}
