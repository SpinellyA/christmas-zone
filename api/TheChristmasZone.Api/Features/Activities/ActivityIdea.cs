using System.ComponentModel.DataAnnotations.Schema;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Activities;

/// <summary>
/// Something a friend would like to do at the party. Only a suggestion: the Host picks from the pool and puts the real
/// thing on the program as an event.
/// </summary>
public class ActivityIdea
{
    [DatabaseGenerated(DatabaseGeneratedOption.None)]
    public Guid Id { get; set; } = Guid.NewGuid();

    public required string Title { get; set; }
    public ActivityKind Kind { get; set; }

    /// <summary>How it works or what it needs; optional, so it can be empty.</summary>
    public string Details { get; set; } = "";

    public int SuggestedById { get; set; }
    public Participant SuggestedBy { get; set; } = null!;

    /// <summary>They asked to stay unnamed: nobody is told who suggested it, not even the Host.</summary>
    public bool IsAnonymous { get; set; }

    /// <summary>When it was suggested (server clock). Breaks ties between ideas with the same hearts.</summary>
    public DateTimeOffset SuggestedAt { get; set; }

    public List<ActivityIdeaVote> Votes { get; set; } = [];
}
