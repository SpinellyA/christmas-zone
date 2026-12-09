using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Tab;

/// <summary>One friend's line on the tab. Amounts are whole pesos (see <see cref="TabLine"/>).</summary>
/// <param name="AgreedNet">The net they agreed to, or null.</param>
/// <param name="AgreementStale">They agreed, but their net has changed since (prices, claims or tanks moved).</param>
public sealed record TabMemberResponse(
    ParticipantResponse Participant,
    int Share,
    int Fronted,
    int Net,
    int? TankAmount,
    bool TankActive,
    TabStatus Status,
    int? AgreedNet,
    bool AgreementStale);
