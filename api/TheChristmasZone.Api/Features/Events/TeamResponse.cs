namespace TheChristmasZone.Api.Features.Events;

/// <summary>A team as the API sends it (and as the Host sends it in an event form).</summary>
public sealed record TeamResponse(string Name, IReadOnlyList<string> MemberSlugs);
