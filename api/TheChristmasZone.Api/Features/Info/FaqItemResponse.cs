namespace TheChristmasZone.Api.Features.Info;

/// <summary>Matches the frontend's <c>FaqItem</c> type (web/src/lib/features/info/faqItem.ts).</summary>
public sealed record FaqItemResponse(string Question, string Answer);
