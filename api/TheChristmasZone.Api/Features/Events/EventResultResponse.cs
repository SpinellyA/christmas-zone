using TheChristmasZone.Api.Features.Results;

namespace TheChristmasZone.Api.Features.Events;

/// <summary>An event's podium (places 1 to 3), and when it was recorded.</summary>
public sealed record EventResultResponse(DateTimeOffset RecordedAt, IReadOnlyList<PodiumPlaceResponse> Placements);
