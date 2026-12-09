namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>One message a <see cref="HubListener"/> heard: its name and its payload as raw JSON (null when it had none).</summary>
public sealed record HeardMessage(string Event, string? PayloadJson);
