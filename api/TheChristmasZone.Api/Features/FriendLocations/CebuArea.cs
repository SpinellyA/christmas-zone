namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>A well-known neighbourhood or barangay, with a rough middle point.</summary>
/// <param name="Name">The name people use ("Banilad", "IT Park / Apas"), shown as "around Banilad".</param>
/// <param name="Centre">Its approximate middle.</param>
public sealed record CebuArea(string Name, GeoPoint Centre);
