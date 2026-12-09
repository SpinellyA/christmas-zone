namespace TheChristmasZone.Api.Shared.Security;

/// <summary>
/// A label on a route that the TV in the room (a Party Mode display session) may read, as well as the friends.
/// Endpoints add it in <c>Configure()</c> with <c>Options(route => route.WithMetadata(new ShownOnPartyScreen()))</c>.
/// Routes without it refuse a display session (403), so anything new is private by default.
/// </summary>
public sealed class ShownOnPartyScreen;
