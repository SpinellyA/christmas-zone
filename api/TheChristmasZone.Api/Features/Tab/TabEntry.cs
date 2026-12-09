using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Tab;

/// <summary>
/// One friend's own settings on the tab: their tank, the net they agreed to, and whether the Host marked them paid.
/// A friend without a row simply has no tank and is Pending.
/// </summary>
[PrimaryKey(nameof(ParticipantId))]
public class TabEntry
{
    public int ParticipantId { get; set; }
    public Participant Participant { get; set; } = null!;

    /// <summary>The amount they chose to pay (whole pesos), or null for an even split.</summary>
    public int? TankAmount { get; set; }

    /// <summary>The net they agreed to (whole pesos), or null if they haven't agreed.</summary>
    public int? AgreedNet { get; set; }

    /// <summary>The Host marked them paid (or paid back).</summary>
    public bool IsPaid { get; set; }
}
