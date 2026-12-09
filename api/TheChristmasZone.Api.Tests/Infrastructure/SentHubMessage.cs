namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>One message sent through a <see cref="RecordingHubContext"/>: to whom ("group:friends"), its name and arguments.</summary>
public sealed record SentHubMessage(string Audience, string Event, IReadOnlyList<object?> Arguments);
