using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>Who buys for whom. Private: there is no public endpoint for this (stage 2 adds sign-in).</summary>
[Index(nameof(GiverId), IsUnique = true)]
[Index(nameof(ReceiverId), IsUnique = true)]
public class SantaPairing
{
    public int Id { get; set; }
    public int GiverId { get; set; }
    public Participant Giver { get; set; } = null!;
    public int ReceiverId { get; set; }
    public Participant Receiver { get; set; } = null!;
}
