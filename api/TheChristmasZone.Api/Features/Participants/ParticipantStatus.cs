namespace TheChristmasZone.Api.Features.Participants;

/// <summary>Where someone is with their invite. Stored and sent as its name ("Invited", "Joined").</summary>
public enum ParticipantStatus
{
    /// <summary>The Host made the invite, but they haven't entered their code yet. Shown greyed out on the guest list.</summary>
    Invited,

    /// <summary>They've entered their code at least once: officially in.</summary>
    Joined
}
