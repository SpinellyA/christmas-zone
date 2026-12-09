namespace TheChristmasZone.Api.Features.Tab;

/// <summary><c>GET /api/tab</c>: the whole tab, for signed-in friends only (never public, never the TV).</summary>
public sealed record TabResponse(
    int Total,
    int FairShare,
    bool Locked,
    IReadOnlyList<TabMemberResponse> Members,
    IReadOnlyList<PotLineResponse> PotLines);
