namespace TheChristmasZone.Api.Features.LiveUpdates;

/// <summary>
/// The names of the messages the hub sends. The web app listens for the same names
/// (web/src/lib/features/live/partyHubEvents.ts). Payloads are small and never private: an id or public data.
/// </summary>
public static class PartyHubEvents
{
    /// <summary>To everyone: a podium was recorded. Payload <see cref="ResultRecordedMessage"/>.</summary>
    public const string ResultRecorded = "ResultRecorded";

    /// <summary>To everyone: new news. Payload: the announcement, exactly as <c>GET /api/announcements</c> shows it.</summary>
    public const string AnnouncementPosted = "AnnouncementPosted";

    /// <summary>To friends: the draw or its state changed. No payload: each friend asks for their own match.</summary>
    public const string SecretSantaChanged = "SecretSantaChanged";

    /// <summary>To friends: a seat was claimed or released. Payload <see cref="PotluckChangedMessage"/>.</summary>
    public const string PotluckChanged = "PotluckChanged";

    /// <summary>To friends: a song was requested, hearted, un-hearted or played. Payload <see cref="SongsChangedMessage"/>.</summary>
    public const string SongsChanged = "SongsChanged";

    /// <summary>To friends: an activity idea was suggested, hearted, un-hearted or removed. No payload.</summary>
    public const string ActivityIdeasChanged = "ActivityIdeasChanged";

    /// <summary>
    /// To everyone (TV too): the guest list changed, because an invite was created, edited or removed, or someone joined.
    /// Payload <see cref="GuestsChangedMessage"/>.
    /// </summary>
    public const string GuestsChanged = "GuestsChanged";

    /// <summary>
    /// To everyone (TV too): an event was added, edited, removed or reordered, or its bracket moved on.
    /// Payload <see cref="ProgramChangedMessage"/>.
    /// </summary>
    public const string ProgramChanged = "ProgramChanged";

    /// <summary>To everyone (TV too): the Host moved the party's dates, and with them the whole program. No payload.</summary>
    public const string PartyChanged = "PartyChanged";

    /// <summary>To friends: the tab changed (a price, claim, waiver, tank, agreement, payment or the lock). No payload.</summary>
    public const string TabChanged = "TabChanged";
}
