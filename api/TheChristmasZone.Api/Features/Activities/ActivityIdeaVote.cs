using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Activities;

/// <summary>One friend's heart on one idea. The key (idea, friend) means one heart per person per idea.</summary>
[PrimaryKey(nameof(ActivityIdeaId), nameof(ParticipantId))]
public class ActivityIdeaVote
{
    public Guid ActivityIdeaId { get; set; }
    public ActivityIdea ActivityIdea { get; set; } = null!;
    public int ParticipantId { get; set; }
    public Participant Participant { get; set; } = null!;
}
