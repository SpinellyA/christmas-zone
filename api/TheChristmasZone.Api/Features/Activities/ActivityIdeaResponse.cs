using System.Linq.Expressions;

namespace TheChristmasZone.Api.Features.Activities;

/// <summary>
/// An idea as one friend sees it. Matches the frontend's <c>ActivityIdea</c> type
/// (web/src/lib/features/activities/activityIdea.ts). Hearts are only counted, never named: the author's own heart comes
/// first, so a list of names would give an anonymous author away.
/// </summary>
/// <param name="SuggestedBySlug">Null when they chose to stay anonymous.</param>
public sealed record ActivityIdeaResponse(
    Guid Id,
    string Title,
    ActivityKind Kind,
    string Details,
    string? SuggestedBySlug,
    int Hearts,
    bool IsHearted,
    bool IsMine)
{
    /// <summary>Builds the response for one friend inside the database query.</summary>
    public static Expression<Func<ActivityIdea, ActivityIdeaResponse>> For(string mySlug) => idea =>
        new ActivityIdeaResponse(
            idea.Id,
            idea.Title,
            idea.Kind,
            idea.Details,
            idea.IsAnonymous ? null : idea.SuggestedBy.Slug,
            idea.Votes.Count,
            idea.Votes.Any(vote => vote.Participant.Slug == mySlug),
            idea.SuggestedBy.Slug == mySlug);
}
