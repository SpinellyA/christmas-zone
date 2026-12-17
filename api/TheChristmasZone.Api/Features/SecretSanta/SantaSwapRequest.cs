using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// One friend asking another to swap matches: each takes over the person the other was buying for. A friend has at most
/// one request of their own at a time. Answered ones stay, so both see what happened, until the next request or draw.
/// </summary>
[Index(nameof(SenderId), IsUnique = true)]
public class SantaSwapRequest
{
    [DatabaseGenerated(DatabaseGeneratedOption.None)]
    public Guid Id { get; set; } = Guid.NewGuid();

    public int SenderId { get; set; }
    public Participant Sender { get; set; } = null!;
    public int RecipientId { get; set; }
    public Participant Recipient { get; set; } = null!;
    public SantaSwapStatus Status { get; set; } = SantaSwapStatus.Pending;
}
