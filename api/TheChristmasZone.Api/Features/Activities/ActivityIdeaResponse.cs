using System.Linq.Expressions;

namespace TheChristmasZone.Api.Features.Activities;

/// <summary>Matches the frontend's <c>ActivityIdea</c> type (web/src/lib/features/activities/activityIdea.ts).</summary>
public sealed record ActivityIdeaResponse(
    Guid Id,
    string Title,
    ActivityKind Kind,
    string Details,
    string SuggestedBySlug,
    IReadOnlyList<string> VoterSlugs)
{
    /// <summary>Builds the response inside the database query.</summary>
    public static readonly Expression<Func<ActivityIdea, ActivityIdeaResponse>> FromIdea = idea =>
        new ActivityIdeaResponse(
            idea.Id,
            idea.Title,
            idea.Kind,
            idea.Details,
            idea.SuggestedBy.Slug,
            idea.Votes
                .OrderBy(vote => vote.Participant.Id)
                .Select(vote => vote.Participant.Slug)
                .ToList());
}
