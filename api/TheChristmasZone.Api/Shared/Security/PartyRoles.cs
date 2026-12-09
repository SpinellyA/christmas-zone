namespace TheChristmasZone.Api.Shared.Security;

/// <summary>Roles a session token can carry.</summary>
public static class PartyRoles
{
    /// <summary>The Host: Admin routes. Given to the friend whose <c>IsHost</c> flag is set.</summary>
    public const string Host = "host";


    /// <summary>
    /// The TV in the room (Party Mode). Not a person: it has no slug, so it can't act as anyone, and it can
    /// only read the routes marked <see cref="ShownOnPartyScreen"/>.
    /// </summary>
    public const string Display = "display";
}
